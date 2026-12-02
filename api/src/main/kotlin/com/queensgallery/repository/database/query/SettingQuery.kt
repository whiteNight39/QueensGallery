package com.queensgallery.repository.database.query

import com.queensgallery.utility.constant.PrefixConstant

object SettingQuery {
    /** The one settings row, seeded by V6. */
    const val READ = """
        SELECT * FROM ${PrefixConstant.ENTITY}SETTING
        WHERE settingStatus <> 'DELETED'
        ORDER BY settingId
        LIMIT 1
    """

    const val UPDATE = """
        UPDATE ${PrefixConstant.ENTITY}SETTING SET
            settingShopLatitude = :settingShopLatitude,
            settingShopLongitude = :settingShopLongitude,
            settingPickupAddress = :settingPickupAddress,
            settingNoticeDays = :settingNoticeDays,
            settingOrderDeadline = CAST(:settingOrderDeadline AS DATE),
            settingLastDate = CAST(:settingLastDate AS DATE),
            settingWhatsapp = :settingWhatsapp,
            settingPhone = :settingPhone,
            settingInstagram = :settingInstagram,
            settingTiktok = :settingTiktok,
            settingUpdatedAt = (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Lagos')
        WHERE settingId = :settingId
        RETURNING *
    """
}
