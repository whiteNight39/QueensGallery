package com.queensgallery.model.response

import java.math.BigDecimal

data class SettingResponse(
    val shopLatitude: Double? = null,
    val shopLongitude: Double? = null,
    val pickupAddress: String? = null,
    val noticeDays: Int? = null,
    val orderDeadline: String? = null,
    val lastDate: String? = null,
    val whatsapp: String? = null,
    val phone: String? = null,
    /** One or more handles, comma-separated. */
    val instagram: String? = null,
    val tiktok: String? = null,
    val bands: List<DeliveryBandResponse> = emptyList(),
    /** Every place, offered or not; the shop shows those with [DeliveryZoneResponse.offered]. */
    val zones: List<DeliveryZoneResponse> = emptyList(),
)

data class DeliveryZoneResponse(
    val code: String? = null,
    val name: String? = null,
    val fee: BigDecimal? = null,
    val byDistance: Boolean = false,
    val offered: Boolean = false,
)

data class DeliveryBandResponse(
    val upToKm: BigDecimal? = null,
    val fee: BigDecimal? = null,
)
