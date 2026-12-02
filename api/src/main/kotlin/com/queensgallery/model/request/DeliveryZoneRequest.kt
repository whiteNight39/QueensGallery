package com.queensgallery.model.request

import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.math.BigDecimal

/**
 * A place on the settings page. Leave [code] out for a new place; send it back unchanged to edit one.
 * [fee] empty = not offered at checkout yet. [byDistance] = priced by the distance bands instead of [fee].
 */
data class DeliveryZoneRequest(
    val code: String? = null,
    @field:NotBlank(message = "Every delivery place needs a name")
    @field:Size(max = 60, message = "Keep place names under 60 characters")
    val name: String = "",
    @field:DecimalMin(value = "0", message = "Delivery fees can't be negative")
    val fee: BigDecimal? = null,
    val byDistance: Boolean = false,
)
