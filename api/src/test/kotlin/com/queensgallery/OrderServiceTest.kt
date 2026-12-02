package com.queensgallery

import com.queensgallery.exception.ApiErrorException
import com.queensgallery.exception.BadRequestException
import com.queensgallery.exception.UnableToLocateRecordException
import com.queensgallery.model.entity.DeliveryBand
import com.queensgallery.model.entity.DeliveryZone
import com.queensgallery.model.entity.Order
import com.queensgallery.model.entity.OrderItem
import com.queensgallery.model.entity.Product
import com.queensgallery.model.entity.ProductOption
import com.queensgallery.model.entity.Setting
import com.queensgallery.model.request.OrderCreateRequest
import com.queensgallery.model.request.OrderItemRequest
import com.queensgallery.model.request.OrderUpdateRequest
import com.queensgallery.model.response.OrderPaymentResponse
import com.queensgallery.model.response.OrderResponse
import com.queensgallery.repository.database.OrderRepository
import com.queensgallery.repository.database.ProductRepository
import com.queensgallery.repository.database.SettingRepository
import com.queensgallery.service.PaymentService
import com.queensgallery.service.OrderService
import com.queensgallery.support.Fixture
import com.queensgallery.utility.constant.GSON
import com.queensgallery.utility.constant.OrderStatus
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.ArgumentMatchers.any
import org.mockito.ArgumentMatchers.anyInt
import org.mockito.ArgumentMatchers.anyList
import org.mockito.ArgumentMatchers.anyString
import org.mockito.Mockito.doReturn
import org.mockito.Mockito.never
import org.mockito.Mockito.times
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import java.math.BigDecimal
import java.time.Clock
import java.time.Instant
import java.time.ZoneId

class OrderServiceTest {
    // 29 Nov 2026, 10:00 in Lagos.
    private val clock = Clock.fixed(Instant.parse("2026-11-29T09:00:00Z"), ZoneId.of("Africa/Lagos"))
    private val shop = Setting(
        settingId = 100, settingShopLatitude = 7.496556, settingShopLongitude = 4.518722,
        settingPickupAddress = "Ibadan-Ife Road", settingNoticeDays = 1, settingOrderDeadline = "2026-12-20",
    )
    private val bands = listOf(
        DeliveryBand(deliveryBandUpToKm = BigDecimal(3), deliveryBandFee = BigDecimal(1000)),
        DeliveryBand(deliveryBandUpToKm = BigDecimal(15), deliveryBandFee = BigDecimal(3500)),
    )
    private val zones = listOf(
        DeliveryZone(deliveryZoneCode = "ile-ife", deliveryZoneName = "Ile-Ife", deliveryZoneByDistance = true),
        DeliveryZone(deliveryZoneCode = "lagos", deliveryZoneName = "Lagos", deliveryZoneFee = BigDecimal(8000), deliveryZoneByDistance = false),
        DeliveryZone(deliveryZoneCode = "ekiti", deliveryZoneName = "Ekiti State", deliveryZoneFee = null, deliveryZoneByDistance = false),
    )
    private val request = OrderCreateRequest(
        customerName = "Kemi Ade", customerPhone = "0803 123 4567", customerEmail = " Kemi@Example.com ",
        fulfilment = "DELIVERY", zone = "ile-ife", latitude = 7.4762, longitude = 4.5701, address = "Blue gate after the mosque",
        date = "2026-12-01", items = listOf(OrderItemRequest(productId = 100, productOptionId = 200, quantity = 2)),
    )

    private fun fixture(): Fixture<OrderService> {
        val f = Fixture(OrderService::class.java, real = listOf(clock))
        val settings = f.dependency(SettingRepository::class.java)
        `when`(settings.read()).thenReturn(shop)
        `when`(settings.readBands()).thenReturn(bands)
        `when`(settings.readZones()).thenReturn(zones)
        val products = f.dependency(ProductRepository::class.java)
        `when`(products.readByIds(anyList())).thenReturn(listOf(Product(productId = 100, productName = "Christmas Cake", productVisible = true)))
        `when`(products.readOptionsByIds(anyList())).thenReturn(
            listOf(ProductOption(productOptionId = 200, productOptionProductId = 100, productOptionLabel = "Loaf", productOptionPrice = BigDecimal(10000))),
        )
        `when`(f.dependency(OrderRepository::class.java).create(any() ?: Order(), anyList()))
            .thenAnswer { it.getArgument<Order>(0).apply { orderId = 1 } }
        `when`(f.dependency(PaymentService::class.java).start(any() ?: Order())).thenReturn("https://checkout.paystack.com/abc")
        return f
    }

    @Test
    fun `prices come from the database, the fee from the pin, and phones are stored as +234`() {
        val data = fixture().service.create(request).data as OrderResponse

        assertEquals(BigDecimal(20000), data.subtotal)
        assertEquals(6.1, data.distanceKm)
        assertEquals(BigDecimal(3500), data.deliveryFee)
        assertEquals(BigDecimal(23500), data.total)
        assertEquals("+2348031234567", data.customerPhone)
        assertEquals("kemi@example.com", data.customerEmail)
        assertEquals(OrderStatus.AWAITING_PAYMENT, data.status)
        assertTrue(data.ref!!.matches(Regex("QG-\\d{5}")))
        assertEquals("Loaf", data.items.single().optionLabel)
        assertEquals("https://checkout.paystack.com/abc", data.paymentUrl)
    }

    @Test
    fun `a place with its own fee pays that fee wherever the pin is, and the order names the place`() {
        val data = fixture().service.create(request.copy(zone = "LAGOS", latitude = 6.5244, longitude = 3.3792)).data as OrderResponse
        assertEquals(BigDecimal(8000), data.deliveryFee)
        assertEquals(BigDecimal(28000), data.total)
        assertEquals("Lagos", data.deliveryZone)
    }

    @Test
    fun `no place, an unknown place and a place with no fee yet are refused`() {
        val f = fixture()
        assertThrows(BadRequestException::class.java) { f.service.create(request.copy(zone = null)) }
        assertThrows(BadRequestException::class.java) { f.service.create(request.copy(zone = "abuja")) }
        assertThrows(BadRequestException::class.java) { f.service.create(request.copy(zone = "ekiti")) }
    }

    @Test
    fun `pickup has no fee and no pin`() {
        val data = fixture().service.create(request.copy(fulfilment = "PICKUP", latitude = null, longitude = null)).data as OrderResponse
        assertEquals(BigDecimal.ZERO, data.deliveryFee)
        assertEquals(null, data.latitude)
    }

    @Test
    fun `a far pin, a date too soon, a passed deadline and a gift without a Nigerian number are refused`() {
        val f = fixture()
        assertThrows(BadRequestException::class.java) { f.service.create(request.copy(latitude = 7.75, longitude = 4.56)) }
        assertThrows(BadRequestException::class.java) { f.service.create(request.copy(date = "2026-11-29")) }
        assertThrows(BadRequestException::class.java) {
            f.service.create(request.copy(isGift = true, recipientName = "Aunty Bisi", recipientPhone = "+44 7700 900123"))
        }
        `when`(f.dependency(SettingRepository::class.java).read()).thenReturn(shop.copy(settingOrderDeadline = "2026-11-28"))
        assertThrows(BadRequestException::class.java) { f.service.create(request) }
    }

    @Test
    fun `a hidden product or a size from another product is refused`() {
        val f = fixture()
        `when`(f.dependency(ProductRepository::class.java).readOptionsByIds(anyList())).thenReturn(
            listOf(ProductOption(productOptionId = 200, productOptionProductId = 999, productOptionPrice = BigDecimal.ONE)),
        )
        assertThrows(BadRequestException::class.java) { f.service.create(request) }
    }

    @Test
    fun `a size priced at nothing can't be ordered`() {
        val f = fixture()
        `when`(f.dependency(ProductRepository::class.java).readOptionsByIds(anyList())).thenReturn(
            listOf(ProductOption(productOptionId = 200, productOptionProductId = 100, productOptionLabel = "Loaf", productOptionPrice = BigDecimal.ZERO)),
        )
        assertThrows(BadRequestException::class.java) { f.service.create(request) }
    }

    @Test
    fun `an order is read by its ref only with the email or phone it was placed with, unless by the owner`() {
        val f = Fixture(OrderService::class.java, real = listOf(clock))
        val orders = f.dependency(OrderRepository::class.java)
        `when`(orders.readByRef("QG-12345")).thenReturn(Order(orderId = 1, orderRef = "QG-12345", orderCustomerEmail = "kemi@example.com", orderCustomerPhone = "+2348031234567"))
        `when`(orders.readItems(anyList())).thenReturn(emptyList<OrderItem>())

        f.service.read("QG-12345", "KEMI@example.com", isOwner = false)
        f.service.read("QG-12345", "0803 123 4567", isOwner = false)
        f.service.read("QG-12345", null, isOwner = true)
        assertThrows(com.queensgallery.exception.UnableToLocateRecordException::class.java) { f.service.read("QG-12345", "other@example.com", isOwner = false) }
        assertThrows(com.queensgallery.exception.UnableToLocateRecordException::class.java) { f.service.read("QG-12345", null, isOwner = false) }
    }

    private val unpaid = Order(
        orderId = 1, orderRef = "QG-12345", orderCustomerName = "Kemi Ade", orderCustomerEmail = "kemi@example.com",
        orderCustomerPhone = "+2348031234567", orderAddress = "Blue gate after the mosque", orderStatus = OrderStatus.AWAITING_PAYMENT,
    )

    private fun payFixture(): Fixture<OrderService> {
        val f = Fixture(OrderService::class.java, real = listOf(clock))
        `when`(f.dependency(OrderRepository::class.java).readByRef("QG-12345")).thenReturn(unpaid)
        `when`(f.dependency(PaymentService::class.java).start(any() ?: Order())).thenReturn("https://checkout.paystack.com/xyz")
        return f
    }

    @Test
    fun `order pay refuses a wrong or missing contact exactly like an unknown ref, and starts no payment`() {
        val f = payFixture()
        val unknown = assertThrows(UnableToLocateRecordException::class.java) { f.service.pay("QG-99999", "kemi@example.com", isOwner = false) }
        for (contact in listOf("other@example.com", "0803 000 0000", "", null)) {
            val refused = assertThrows(UnableToLocateRecordException::class.java) { f.service.pay("QG-12345", contact, isOwner = false) }
            assertEquals(unknown.message, refused.message)
        }
        verify(f.dependency(PaymentService::class.java), never()).start(any() ?: Order())
    }

    @Test
    fun `order pay accepts the order's email or phone in any form, and the owner without one`() {
        val f = payFixture()
        for (contact in listOf(" KEMI@example.com ", "0803 123 4567", "+234 803 123 4567")) {
            assertEquals("00", f.service.pay("QG-12345", contact, isOwner = false).responseCode)
        }
        assertEquals("00", f.service.pay(" QG-12345 ", null, isOwner = true).responseCode)
        verify(f.dependency(PaymentService::class.java), times(4)).start(unpaid)
    }

    @Test
    fun `order pay returns only the ref and Paystack's page, never the buyer's details`() {
        val response = payFixture().service.pay("QG-12345", "kemi@example.com", isOwner = false)

        assertEquals(OrderPaymentResponse(ref = "QG-12345", paymentUrl = "https://checkout.paystack.com/xyz"), response.data)
        val json = GSON.toJson(response.data)
        for (secret in listOf("Kemi", "kemi@example.com", "2348031234567", "Blue gate")) assertFalse(json.contains(secret), json)
    }

    @Test
    fun `order pay on a paid order says so once the contact matches`() {
        val f = payFixture()
        `when`(f.dependency(OrderRepository::class.java).readByRef("QG-12345")).thenReturn(unpaid.copy(orderStatus = OrderStatus.PAID))
        assertThrows(BadRequestException::class.java) { f.service.pay("QG-12345", "kemi@example.com", isOwner = false) }
        assertThrows(UnableToLocateRecordException::class.java) { f.service.pay("QG-12345", "other@example.com", isOwner = false) }
        verify(f.dependency(PaymentService::class.java), never()).start(any() ?: Order())
    }

    @Test
    fun `create still returns the order and its ref when Paystack won't start, and places it only once`() {
        val f = fixture()
        val orders = f.dependency(OrderRepository::class.java)
        `when`(f.dependency(PaymentService::class.java).start(any() ?: Order()))
            .thenThrow(ApiErrorException("We couldn't start the payment. Please try again."))

        val response = f.service.create(request)
        val data = response.data as OrderResponse

        assertEquals("00", response.responseCode)
        assertTrue(data.ref!!.matches(Regex("QG-\\d{5}")))
        assertEquals(OrderStatus.AWAITING_PAYMENT, data.status)
        assertNull(data.paymentUrl)
        assertEquals(BigDecimal(23500), data.total)
        verify(orders, times(1)).create(any() ?: Order(), anyList())
        verify(orders, never()).updateStatus(anyInt(), anyString(), anyString())

        // The buyer then pays that same order with its ref and their email: no second order.
        `when`(orders.readByRef(data.ref)).thenReturn(unpaid.copy(orderRef = data.ref))
        doReturn("https://checkout.paystack.com/retry").`when`(f.dependency(PaymentService::class.java)).start(any() ?: Order())
        val retry = f.service.pay(data.ref, "kemi@example.com", isOwner = false).data as OrderPaymentResponse
        assertEquals("https://checkout.paystack.com/retry", retry.paymentUrl)
        verify(orders, times(1)).create(any() ?: Order(), anyList())
    }

    @Test
    fun `pickup orders go ready then collected, and steps can't be skipped`() {
        val f = Fixture(OrderService::class.java, real = listOf(clock))
        val orders = f.dependency(OrderRepository::class.java)
        val paidPickup = Order(orderId = 1, orderFulfilment = "PICKUP", orderStatus = OrderStatus.PAID)
        `when`(orders.readById(1)).thenReturn(paidPickup)
        `when`(orders.updateStatus(1, OrderStatus.PAID, OrderStatus.READY_FOR_PICKUP)).thenReturn(paidPickup.copy(orderStatus = OrderStatus.READY_FOR_PICKUP))
        `when`(orders.readItems(anyList())).thenReturn(emptyList<OrderItem>())

        val data = f.service.update(OrderUpdateRequest(orderId = 1, status = "ready_for_pickup")).data as OrderResponse
        assertEquals(OrderStatus.READY_FOR_PICKUP, data.status)

        assertThrows(BadRequestException::class.java) { f.service.update(OrderUpdateRequest(orderId = 1, status = OrderStatus.OUT_FOR_DELIVERY)) }
        assertThrows(BadRequestException::class.java) { f.service.update(OrderUpdateRequest(orderId = 1, status = OrderStatus.COLLECTED)) }
        assertThrows(BadRequestException::class.java) { f.service.update(OrderUpdateRequest(orderId = 1, status = OrderStatus.PAID)) }
    }
}
