package com.queensgallery.model.entity

import java.math.BigDecimal

/**
 * A place the shop delivers to. [deliveryZoneByDistance] (Ile-Ife) is priced by the distance bands from the shop pin;
 * any other place pays [deliveryZoneFee]. A place with neither isn't offered at checkout yet.
 */
data class DeliveryZone(
    var deliveryZoneId: Int? = null,
    var deliveryZoneCode: String? = null,
    var deliveryZoneName: String? = null,
    var deliveryZoneFee: BigDecimal? = null,
    var deliveryZoneByDistance: Boolean? = null,
    var deliveryZoneSortOrder: Int? = null,
    var deliveryZoneMaker: String? = null,
    var deliveryZoneChecker: String? = null,
    var deliveryZoneStatus: String? = null,
    var deliveryZoneCreatedAt: String? = null,
    var deliveryZoneUpdatedAt: String? = null,
) {
    /** Shown at checkout: priced by distance, or a fee has been set. */
    val offered: Boolean get() = deliveryZoneByDistance == true || deliveryZoneFee != null
}
