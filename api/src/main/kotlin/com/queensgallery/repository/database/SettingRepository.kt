package com.queensgallery.repository.database

import com.queensgallery.model.entity.DeliveryBand
import com.queensgallery.model.entity.DeliveryZone
import com.queensgallery.model.entity.Setting
import com.queensgallery.repository.database.query.DeliveryBandQuery
import com.queensgallery.repository.database.query.DeliveryZoneQuery
import com.queensgallery.repository.database.query.SettingQuery
import org.jdbi.v3.core.Jdbi
import org.jdbi.v3.core.kotlin.mapTo
import org.springframework.stereotype.Repository

/** The one settings row, the delivery bands and the delivery zones, which are edited together on the admin Settings page. */
interface SettingRepository {
    fun read(): Setting?
    fun readBands(): List<DeliveryBand>
    fun readZones(): List<DeliveryZone>
    /** The settings row and the full lists of bands and zones (replacing the old ones), in one transaction. */
    fun update(setting: Setting, bands: List<DeliveryBand>, zones: List<DeliveryZone>): Setting?
}

@Repository
class SettingRepositoryImpl(private val jdbi: Jdbi) : SettingRepository {

    override fun read(): Setting? {
        return jdbi.withHandle<Setting?, Exception> { handle ->
            handle.createQuery(SettingQuery.READ)
                .mapTo<Setting>()
                .findOne()
                .orElse(null)
        }
    }

    override fun readBands(): List<DeliveryBand> {
        return jdbi.withHandle<List<DeliveryBand>, Exception> { handle ->
            handle.createQuery(DeliveryBandQuery.READ_ALL)
                .mapTo<DeliveryBand>()
                .list()
        }
    }

    override fun readZones(): List<DeliveryZone> {
        return jdbi.withHandle<List<DeliveryZone>, Exception> { handle ->
            handle.createQuery(DeliveryZoneQuery.READ_ALL)
                .mapTo<DeliveryZone>()
                .list()
        }
    }

    override fun update(setting: Setting, bands: List<DeliveryBand>, zones: List<DeliveryZone>): Setting? {
        return jdbi.inTransaction<Setting?, Exception> { handle ->
            val updated = handle.createQuery(SettingQuery.UPDATE)
                .bindBean(setting)
                .mapTo<Setting>()
                .findOne()
                .orElse(null)
                ?: return@inTransaction null
            handle.createUpdate(DeliveryBandQuery.DELETE_ALL).execute()
            bands.forEach { band -> handle.createUpdate(DeliveryBandQuery.INSERT).bindBean(band).execute() }
            handle.createUpdate(DeliveryZoneQuery.DELETE_ALL).execute()
            zones.forEach { zone -> handle.createUpdate(DeliveryZoneQuery.INSERT).bindBean(zone).execute() }
            updated
        }
    }
}
