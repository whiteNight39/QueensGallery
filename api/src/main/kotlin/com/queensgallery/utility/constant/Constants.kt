package com.queensgallery.utility.constant

import com.google.gson.Gson

val GSON = Gson()

object PrefixConstant {
    const val ENTITY = "PUBLIC.QG_"
}

/** Field and header names masked in the logs and the audit log. Add any new secret field here. */
object SensitiveDetails {
    val SENSITIVE_PARAMETERS = listOf(
        "password", "pin", "customerPassword", "customerConfirmPassword", "customerPasswordConfirmation", "customerOldPassword",
        "transactionPin", "currentPin", "oldPin", "newPin", "confirmPin", "pinConfirmation", "newPinConfirmation",
        "otp", "customerOtp", "oldPassword", "currentPassword", "newPassword", "confirmPassword", "confirmNewPassword",
        "answer", "answers", "newAnswers", "securityAnswer", "token", "accessToken", "refreshToken", "sessionToken",
        "sessionId", "authorization", "auth", "secret", "apiKey", "authenticationKey", "validationToken",
        "challengeToken", "resetToken", "deviceToken", "verificationToken", "pushId",
        "authorization_code", "authorizationCode", "signature",
        "contact", // order/pay: the buyer's email or phone, given to prove the order is theirs
        // A buyer's personal details (order create, order responses, the owner's order list). The ref, items and
        // totals stay visible so a request can still be traced.
        "customerName", "customerPhone", "customerEmail", "recipientName", "recipientPhone",
        "address", "latitude", "longitude", "cardMessage", "notes",
        "ledgerBalance", "availableBalance", "withdrawableBalance", "withdrawableAmount", "accountBalance",
        "balance", "balanceInNaira", "openingBalance", "maximumBalance", "maximumDeposit",
    )
    val SENSITIVE_HEADERS = listOf("authorization", "auth", "cookie", "set-cookie", "x-api-key", "x-auth-token", "x-access-token", "x-dispatch-key", "x-paystack-signature")
}
