package com.queensgallery.model.request

import jakarta.validation.Valid
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

/** What checkout sends. Totals and the delivery fee are worked out by the server, never sent. */
data class OrderCreateRequest(
    @field:NotBlank(message = "Enter your name")
    @field:Size(max = 100, message = "Keep the name under 100 characters")
    val customerName: String = "",
    @field:NotBlank(message = "Enter your phone number")
    val customerPhone: String = "",
    @field:NotBlank(message = "Enter your email for the receipt")
    @field:Email(message = "Check the email address")
    val customerEmail: String = "",
    val isGift: Boolean = false,
    @field:Size(max = 100, message = "Keep the name under 100 characters")
    val recipientName: String? = null,
    val recipientPhone: String? = null,
    /** Gift only: the shop calls the buyer, not the recipient. */
    val surprise: Boolean = false,
    @field:Size(max = 200, message = "Keep the card message under 200 characters")
    val cardMessage: String? = null,
    @field:Pattern(regexp = "DELIVERY|PICKUP", message = "Choose delivery or pickup")
    val fulfilment: String = "DELIVERY",
    /** Delivery: the code of the place it goes to (setting zones), e.g. "lagos". */
    val zone: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
    @field:Size(max = 300, message = "Keep the address under 300 characters")
    val address: String? = null,
    @field:Size(max = 300, message = "Keep the note under 300 characters")
    val notes: String? = null,
    @field:NotBlank(message = "Choose a date")
    @field:Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}", message = "Date must be yyyy-MM-dd")
    val date: String = "",
    @field:NotEmpty(message = "Your cart is empty")
    @field:Valid
    val items: List<OrderItemRequest> = emptyList(),
)
