package com.queensgallery.repository.database.query

import com.queensgallery.utility.constant.PrefixConstant

object OrderQuery {
    /** Returns no row when the order ref is already taken; the service then tries another. */
    const val INSERT = """
        INSERT INTO ${PrefixConstant.ENTITY}ORDER(
            orderRef,
            orderCustomerName,
            orderCustomerPhone,
            orderCustomerEmail,
            orderIsGift,
            orderRecipientName,
            orderRecipientPhone,
            orderSurprise,
            orderCardMessage,
            orderFulfilment,
            orderLatitude,
            orderLongitude,
            orderDistanceKm,
            orderAddress,
            orderDeliveryZone,
            orderNotes,
            orderDate,
            orderSubtotal,
            orderDeliveryFee,
            orderTotal,
            orderMaker,
            orderChecker,
            orderStatus
        ) VALUES (
            :orderRef,
            :orderCustomerName,
            :orderCustomerPhone,
            :orderCustomerEmail,
            COALESCE(:orderIsGift, FALSE),
            :orderRecipientName,
            :orderRecipientPhone,
            COALESCE(:orderSurprise, FALSE),
            :orderCardMessage,
            :orderFulfilment,
            :orderLatitude,
            :orderLongitude,
            :orderDistanceKm,
            :orderAddress,
            :orderDeliveryZone,
            :orderNotes,
            CAST(:orderDate AS DATE),
            :orderSubtotal,
            COALESCE(:orderDeliveryFee, 0),
            :orderTotal,
            COALESCE(:orderMaker, 'SYSTEM'),
            COALESCE(:orderChecker, 'SYSTEM'),
            COALESCE(:orderStatus, 'AWAITING_PAYMENT')
        )
        ON CONFLICT (orderRef) DO NOTHING
        RETURNING *
    """

    const val READ_BY_REF = """
        SELECT * FROM ${PrefixConstant.ENTITY}ORDER
        WHERE orderRef = UPPER(:orderRef)
    """

    const val READ_BY_ID = """
        SELECT * FROM ${PrefixConstant.ENTITY}ORDER
        WHERE orderId = :orderId
    """

    const val READ_BY_PAYSTACK_REFERENCE = """
        SELECT * FROM ${PrefixConstant.ENTITY}ORDER
        WHERE orderPaystackReference = :reference
    """

    /** Each payment attempt gets its own reference; the latest one is kept on the order. */
    const val SET_PAYSTACK_REFERENCE = """
        UPDATE ${PrefixConstant.ENTITY}ORDER SET
            orderPaystackReference = :reference,
            orderUpdatedAt = (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Lagos')
        WHERE orderId = :orderId
        AND orderStatus = 'AWAITING_PAYMENT'
    """

    /**
     * Only an order still awaiting payment turns PAID, so a repeated webhook changes nothing.
     * Keeps the reference that was actually paid (a buyer may have started more than one attempt).
     */
    const val MARK_PAID = """
        UPDATE ${PrefixConstant.ENTITY}ORDER SET
            orderStatus = 'PAID',
            orderPaystackReference = :reference,
            orderPaidAt = (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Lagos'),
            orderUpdatedAt = (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Lagos')
        WHERE orderId = :orderId
        AND orderStatus = 'AWAITING_PAYMENT'
        RETURNING *
    """

    const val READ_ALL = """
        SELECT * FROM ${PrefixConstant.ENTITY}ORDER
        ORDER BY orderCreatedAt DESC, orderId DESC
    """

    /** Moves an order on only from the status the caller saw, so two taps at once can't skip a step. */
    const val UPDATE_STATUS = """
        UPDATE ${PrefixConstant.ENTITY}ORDER SET
            orderStatus = :toStatus,
            orderUpdatedAt = (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Lagos')
        WHERE orderId = :orderId
        AND orderStatus = :fromStatus
        RETURNING *
    """
}
