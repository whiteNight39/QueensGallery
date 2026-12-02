package com.queensgallery.service

import com.queensgallery.exception.BadRequestException
import com.queensgallery.exception.SuspectedMalfunction
import com.queensgallery.model.entity.DeliveryBand
import com.queensgallery.model.entity.DeliveryZone
import com.queensgallery.model.entity.Setting
import com.queensgallery.model.request.SettingUpdateRequest
import com.queensgallery.model.response.BaseDataResponse
import com.queensgallery.model.response.DeliveryBandResponse
import com.queensgallery.model.response.DeliveryZoneResponse
import com.queensgallery.model.response.SettingResponse
import com.queensgallery.repository.database.SettingRepository
import com.queensgallery.utility.PhoneUtil
import org.springframework.stereotype.Service
import java.time.LocalDate
import java.time.format.DateTimeParseException

@Service
class SettingService(
    private val settingRepository: SettingRepository,
) {

    fun read(): BaseDataResponse {
        val setting = settingRepository.read() ?: throw SuspectedMalfunction("Shop settings are missing.")
        return BaseDataResponse("00", "Success", toResponse(setting, settingRepository.readBands(), settingRepository.readZones()))
    }

    fun update(request: SettingUpdateRequest): BaseDataResponse {
        val current = settingRepository.read() ?: throw SuspectedMalfunction("Shop settings are missing.")

        val deadline = parseDate(request.orderDeadline)
        val lastDate = parseDate(request.lastDate)
        if (deadline != null && lastDate != null && lastDate < deadline) {
            throw BadRequestException("The last delivery day is before the last day to order.")
        }
        val upToKms = request.bands.map { it.upToKm!!.stripTrailingZeros() }
        if (upToKms.toSet().size != upToKms.size) throw BadRequestException("Two bands have the same distance.")
        val zones = zones(request)
        if (zones.any { it.deliveryZoneByDistance == true } && request.bands.isEmpty()) {
            throw BadRequestException("Add at least one distance band for the places priced by distance.")
        }

        val whatsapp = request.whatsapp?.trim()?.ifEmpty { null }?.let {
            PhoneUtil.any(it) ?: throw BadRequestException("Check the WhatsApp number, e.g. 0803 123 4567.")
        }
        val phone = request.phone?.trim()?.ifEmpty { null }?.let {
            PhoneUtil.any(it) ?: throw BadRequestException("Check the phone number, e.g. 0803 123 4567.")
        }

        val setting = Setting(
            settingId = current.settingId,
            settingShopLatitude = request.shopLatitude,
            settingShopLongitude = request.shopLongitude,
            settingPickupAddress = request.pickupAddress.trim(),
            settingNoticeDays = request.noticeDays,
            settingOrderDeadline = deadline?.toString(),
            settingLastDate = lastDate?.toString(),
            settingWhatsapp = whatsapp,
            settingPhone = phone,
            settingInstagram = instagramHandles(request.instagram),
            settingTiktok = handle(request.tiktok, "tiktok.com/"),
        )
        val bands = request.bands.sortedBy { it.upToKm }.map { DeliveryBand(deliveryBandUpToKm = it.upToKm, deliveryBandFee = it.fee) }
        val updated = settingRepository.update(setting, bands, zones) ?: throw SuspectedMalfunction("Shop settings are missing.")
        return BaseDataResponse("00", "Settings saved.", toResponse(updated, settingRepository.readBands(), settingRepository.readZones()))
    }

    private fun parseDate(value: String?): LocalDate? {
        if (value.isNullOrBlank()) return null
        return try {
            LocalDate.parse(value)
        } catch (_: DateTimeParseException) {
            throw BadRequestException("$value isn't a real date.")
        }
    }

    /** The places in the order given. A new place gets a code from its name; names and codes must be unique. */
    private fun zones(request: SettingUpdateRequest): List<DeliveryZone> {
        val zones = request.zones.mapIndexed { index, zone ->
            val name = zone.name.trim()
            DeliveryZone(
                deliveryZoneCode = zone.code?.trim()?.ifEmpty { null } ?: slug(name),
                deliveryZoneName = name,
                deliveryZoneFee = if (zone.byDistance) null else zone.fee,
                deliveryZoneByDistance = zone.byDistance,
                deliveryZoneSortOrder = index + 1,
            )
        }
        if (zones.any { it.deliveryZoneCode!!.isEmpty() }) throw BadRequestException("Give every delivery place a name with letters in it.")
        if (zones.map { it.deliveryZoneName!!.lowercase() }.toSet().size != zones.size) throw BadRequestException("Two delivery places have the same name.")
        if (zones.map { it.deliveryZoneCode!!.lowercase() }.toSet().size != zones.size) throw BadRequestException("Two delivery places are too alike. Rename one.")
        return zones
    }

    private fun slug(name: String) = name.lowercase().replace(Regex("[^a-z0-9]+"), "-").trim('-')

    /** One or more handles, separated by commas or spaces. Each may be "@name", "name" or a pasted profile link. */
    private fun instagramHandles(raw: String?): String? =
        raw?.split(Regex("[,\\s]+"))
            ?.mapNotNull { handle(it, "instagram.com/") }
            ?.distinctBy { it.lowercase() }
            ?.joinToString(", ")
            ?.ifEmpty { null }

    /** "@name", "name" or a pasted profile link on [site], e.g. "tiktok.com/". */
    private fun handle(raw: String?, site: String): String? =
        raw?.trim()
            ?.replace(Regex("^(https?://)?(www\\.)?" + Regex.escape(site), RegexOption.IGNORE_CASE), "")
            ?.removePrefix("@")
            ?.substringBefore("/")
            ?.substringBefore("?")
            ?.ifEmpty { null }

    private fun toResponse(setting: Setting, bands: List<DeliveryBand>, zones: List<DeliveryZone>) = SettingResponse(
        shopLatitude = setting.settingShopLatitude,
        shopLongitude = setting.settingShopLongitude,
        pickupAddress = setting.settingPickupAddress,
        noticeDays = setting.settingNoticeDays,
        orderDeadline = setting.settingOrderDeadline,
        lastDate = setting.settingLastDate,
        whatsapp = setting.settingWhatsapp,
        phone = setting.settingPhone,
        instagram = setting.settingInstagram,
        tiktok = setting.settingTiktok,
        bands = bands.map { DeliveryBandResponse(it.deliveryBandUpToKm, it.deliveryBandFee) },
        zones = zones.map { DeliveryZoneResponse(it.deliveryZoneCode, it.deliveryZoneName, it.deliveryZoneFee, it.deliveryZoneByDistance == true, it.offered) },
    )
}
