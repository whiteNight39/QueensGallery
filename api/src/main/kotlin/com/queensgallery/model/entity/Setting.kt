package com.queensgallery.model.entity

/** The shop settings. There is exactly one row. Phones are stored as +234… */
data class Setting(
    var settingId: Int? = null,
    var settingShopLatitude: Double? = null,
    var settingShopLongitude: Double? = null,
    var settingPickupAddress: String? = null,
    var settingNoticeDays: Int? = null,
    /** Last day to order, yyyy-MM-dd. Null = always taking orders. */
    var settingOrderDeadline: String? = null,
    /** Last delivery or pickup day, yyyy-MM-dd. Null = no limit. */
    var settingLastDate: String? = null,
    var settingWhatsapp: String? = null,
    var settingPhone: String? = null,
    /** One or more handles, comma-separated, without @. */
    var settingInstagram: String? = null,
    /** Handle without @. */
    var settingTiktok: String? = null,
    var settingMaker: String? = null,
    var settingChecker: String? = null,
    var settingStatus: String? = null,
    var settingCreatedAt: String? = null,
    var settingUpdatedAt: String? = null,
)
