package com.queensgallery.model.request

import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import java.math.BigDecimal

/** A size of a product. Leave [code] out for a new size; send it back unchanged to edit an existing one. */
data class ProductOptionRequest(
    val code: String? = null,
    @field:NotBlank(message = "Every size needs a name")
    val label: String = "",
    @field:NotNull(message = "Every size needs a price")
    @field:DecimalMin(value = "1", message = "Every size needs a price of at least ₦1")  // Paystack refuses a ₦0 charge
    val price: BigDecimal? = null,
)
