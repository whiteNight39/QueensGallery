package com.queensgallery

import com.queensgallery.exception.BadRequestException
import com.queensgallery.model.entity.DeliveryZone
import com.queensgallery.model.entity.Setting
import com.queensgallery.model.request.DeliveryBandRequest
import com.queensgallery.model.request.DeliveryZoneRequest
import com.queensgallery.model.request.SettingUpdateRequest
import com.queensgallery.repository.database.SettingRepository
import com.queensgallery.service.SettingService
import com.queensgallery.support.Fixture
import com.queensgallery.utility.PhoneUtil
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.ArgumentMatchers.any
import org.mockito.ArgumentMatchers.anyList
import org.mockito.Mockito.`when`
import org.mockito.Mockito.verify
import java.math.BigDecimal

class SettingServiceTest {
    private val request = SettingUpdateRequest(
        shopLatitude = 7.496556, shopLongitude = 4.518722, pickupAddress = " Ibadan-Ife Road ", noticeDays = 2,
        orderDeadline = "2026-12-20", lastDate = "2026-12-24", whatsapp = "0803 123 4567",
        instagram = "https://instagram.com/queensgallery_ng/", tiktok = "https://www.tiktok.com/@queensgallery_dine?lang=en",
        bands = listOf(DeliveryBandRequest(BigDecimal(6), BigDecimal(1500)), DeliveryBandRequest(BigDecimal(3), BigDecimal(1000))),
        zones = listOf(
            DeliveryZoneRequest(code = "ile-ife", name = "Ile-Ife", byDistance = true, fee = BigDecimal(999)),
            DeliveryZoneRequest(name = " Port Harcourt ", fee = BigDecimal(9000)),
        ),
    )

    private fun fixture(): Fixture<SettingService> {
        val f = Fixture(SettingService::class.java)
        val repository = f.dependency(SettingRepository::class.java)
        `when`(repository.read()).thenReturn(Setting(settingId = 100))
        `when`(repository.update(any() ?: Setting(), anyList(), anyList())).thenAnswer { it.getArgument<Setting>(0) }
        return f
    }

    @Test
    fun `update stores the phone as +234, trims the Instagram link to the handle, and keeps the one row`() {
        val f = fixture()
        f.service.update(request)

        val setting = ArgumentCaptor.forClass(Setting::class.java)
        verify(f.dependency(SettingRepository::class.java)).update(setting.capture() ?: Setting(), anyList(), anyList())
        assertEquals(100, setting.value.settingId)
        assertEquals("+2348031234567", setting.value.settingWhatsapp)
        assertEquals("queensgallery_ng", setting.value.settingInstagram)
        assertEquals("Ibadan-Ife Road", setting.value.settingPickupAddress)
        assertNull(setting.value.settingPhone)
        assertEquals("queensgallery_dine", setting.value.settingTiktok)
    }

    @Test
    fun `several Instagram handles are kept, and places get codes and drop the fee when priced by distance`() {
        val f = fixture()
        f.service.update(request.copy(instagram = "@queensgallery_cake, instagram.com/queensgallery_dine  queensgallery_cake"))

        val setting = ArgumentCaptor.forClass(Setting::class.java)
        @Suppress("UNCHECKED_CAST")
        val zones = ArgumentCaptor.forClass(List::class.java) as ArgumentCaptor<List<DeliveryZone>>
        verify(f.dependency(SettingRepository::class.java)).update(setting.capture() ?: Setting(), anyList(), zones.capture() ?: emptyList())
        assertEquals("queensgallery_cake, queensgallery_dine", setting.value.settingInstagram)
        assertEquals(listOf("ile-ife", "port-harcourt"), zones.value.map { it.deliveryZoneCode })
        assertEquals("Port Harcourt", zones.value[1].deliveryZoneName)
        assertNull(zones.value[0].deliveryZoneFee)
        assertEquals(listOf(1, 2), zones.value.map { it.deliveryZoneSortOrder })
    }

    @Test
    fun `twin places and distance pricing without bands are refused`() {
        val f = fixture()
        assertThrows(BadRequestException::class.java) {
            f.service.update(request.copy(zones = listOf(DeliveryZoneRequest(name = "Lagos", fee = BigDecimal.ONE), DeliveryZoneRequest(name = "lagos", fee = BigDecimal.TEN))))
        }
        assertThrows(BadRequestException::class.java) { f.service.update(request.copy(bands = emptyList())) }
    }

    @Test
    fun `a bad number, twin bands and a last day before the deadline are refused`() {
        val f = fixture()
        assertThrows(BadRequestException::class.java) { f.service.update(request.copy(whatsapp = "abc")) }
        assertThrows(BadRequestException::class.java) {
            f.service.update(request.copy(bands = listOf(DeliveryBandRequest(BigDecimal("3.0"), BigDecimal.ONE), DeliveryBandRequest(BigDecimal(3), BigDecimal.TEN))))
        }
        assertThrows(BadRequestException::class.java) { f.service.update(request.copy(lastDate = "2026-12-19")) }
    }

    @Test
    fun `phone rules match the website`() {
        assertEquals("+2348031234567", PhoneUtil.nigerian("0803 123 4567"))
        assertEquals("+2348031234567", PhoneUtil.nigerian("+234 803 123 4567"))
        assertEquals("+2349051234567", PhoneUtil.nigerian("905-123-4567"))
        assertNull(PhoneUtil.nigerian("+44 7700 900123"))
        assertEquals("+447700900123", PhoneUtil.any("+44 7700 900123"))
        assertEquals("+447700900123", PhoneUtil.any("0044 7700 900123"))
        assertNull(PhoneUtil.any("abc"))
    }
}
