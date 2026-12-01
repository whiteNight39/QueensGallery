package com.queensgallery

import com.queensgallery.utility.LogRedactor
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class LogRedactorTest {

    @Test
    fun `masks secrets at any depth, whatever the case`() {
        val out = LogRedactor.body("""{"email":"a@b.c","PASSWORD":"s3cret-1","nested":{"pin":"1234"},"list":[{"otp":"999999"}]}""")
        assertFalse(listOf("s3cret-1", "1234", "999999").any { it in out }, out)
        assertTrue("a@b.c" in out)
    }

    @Test
    fun `masks a buyer's personal details but keeps the order traceable`() {
        val out = LogRedactor.body(
            """{"responseCode":"00","data":{"orderRef":"QG-12345","customerName":"Kemi Ade","customerPhone":"+2348030000000",
               "customerEmail":"kemi@example.com","recipientName":"Tunde","recipientPhone":"08031111111","address":"12 Ife Road",
               "latitude":7.4871,"longitude":4.5654,"cardMessage":"Happy Christmas","notes":"Gate code 4411",
               "items":[{"name":"Christmas cake","quantity":2}],"total":40000}}""",
        )
        val leaked = listOf("Kemi Ade", "2348030000000", "kemi@example.com", "Tunde", "08031111111", "12 Ife Road",
            "7.4871", "4.5654", "Happy Christmas", "Gate code").filter { it in out }
        assertTrue(leaked.isEmpty(), "leaked $leaked in $out")
        assertTrue(listOf("QG-12345", "Christmas cake", "40000").all { it in out }, out)
    }

    @Test
    fun `never falls back to the raw body`() {
        assertEquals("[non-JSON body omitted]", LogRedactor.body("password=s3cret"))
        assertEquals("[unparseable body omitted]", LogRedactor.body("""{"password":"s3cret" """))
    }
}
