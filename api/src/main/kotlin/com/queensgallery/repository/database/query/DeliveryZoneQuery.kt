package com.queensgallery.repository.database.query

import com.queensgallery.utility.constant.PrefixConstant

object DeliveryZoneQuery {
    const val INSERT = """
        INSERT INTO ${PrefixConstant.ENTITY}DELIVERY_ZONE(
            deliveryZoneCode,
            deliveryZoneName,
            deliveryZoneFee,
            deliveryZoneByDistance,
            deliveryZoneSortOrder,
            deliveryZoneMaker,
            deliveryZoneChecker,
            deliveryZoneStatus
        ) VALUES (
            :deliveryZoneCode,
            :deliveryZoneName,
            :deliveryZoneFee,
            COALESCE(:deliveryZoneByDistance, FALSE),
            COALESCE(:deliveryZoneSortOrder, 0),
            COALESCE(:deliveryZoneMaker, 'SYSTEM'),
            COALESCE(:deliveryZoneChecker, 'SYSTEM'),
            COALESCE(:deliveryZoneStatus, 'ACTIVE')
        )
    """

    /** Zones are replaced as a whole list from the settings page: the old ones are soft-deleted first. */
    const val DELETE_ALL = """
        UPDATE ${PrefixConstant.ENTITY}DELIVERY_ZONE SET
            deliveryZoneStatus = 'DELETED',
            deliveryZoneUpdatedAt = (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Lagos')
        WHERE deliveryZoneStatus <> 'DELETED'
    """

    const val READ_ALL = """
        SELECT * FROM ${PrefixConstant.ENTITY}DELIVERY_ZONE
        WHERE deliveryZoneStatus <> 'DELETED'
        ORDER BY deliveryZoneSortOrder, deliveryZoneId
    """
}
