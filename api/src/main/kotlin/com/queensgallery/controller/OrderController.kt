package com.queensgallery.controller

import com.queensgallery.model.request.OrderCreateRequest
import com.queensgallery.model.request.OrderPayRequest
import com.queensgallery.model.request.OrderVerifyRequest
import com.queensgallery.model.request.OrderUpdateRequest
import com.queensgallery.model.response.BaseDataResponse
import com.queensgallery.security.CurrentAdmin
import com.queensgallery.security.OwnerOnly
import com.queensgallery.service.OrderService
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestAttribute
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@Tag(name = "Order")
@RestController
@RequestMapping("/{stage}/order")
class OrderController(private val orderService: OrderService) {

    /** Checkout: public. */
    @PostMapping("/create")
    fun create(@Valid @RequestBody request: OrderCreateRequest, @PathVariable stage: String): BaseDataResponse {
        return orderService.create(request)
    }

    /** Pay again for an order still awaiting payment: the owner, or anyone who also gives the order's email or phone. */
    @PostMapping("/pay")
    fun pay(
        @Valid @RequestBody request: OrderPayRequest,
        @RequestAttribute(CurrentAdmin.ATTRIBUTE, required = false) admin: CurrentAdmin?,
        @PathVariable stage: String,
    ): BaseDataResponse {
        return orderService.pay(request.orderRef, request.contact, isOwner = admin != null)
    }

    /** The confirmation page, with the reference Paystack adds to the callback URL. Public. */
    @PostMapping("/verify")
    fun verify(@Valid @RequestBody request: OrderVerifyRequest, @PathVariable stage: String): BaseDataResponse {
        return orderService.verifyPayment(request.reference)
    }

    /** An order by its ref: the owner, or anyone who also gives the email or phone it was placed with. */
    @GetMapping("/{orderRef}")
    fun read(
        @PathVariable orderRef: String,
        @RequestParam(required = false) contact: String?,
        @RequestAttribute(CurrentAdmin.ATTRIBUTE, required = false) admin: CurrentAdmin?,
        @PathVariable stage: String,
    ): BaseDataResponse {
        return orderService.read(orderRef, contact, isOwner = admin != null)
    }

    @OwnerOnly
    @GetMapping
    fun list(@PathVariable stage: String): BaseDataResponse {
        return orderService.list()
    }

    @OwnerOnly
    @PostMapping("/update")
    fun update(@Valid @RequestBody request: OrderUpdateRequest, @PathVariable stage: String): BaseDataResponse {
        return orderService.update(request)
    }
}
