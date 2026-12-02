import unittest
from unittest.mock import patch
import contact_delivery as contact

class DeliveryTests(unittest.TestCase):
    def test_contract(self):
        args = ["Visitor", "visitor@example.invalid", "General inquiry", "Question", "Synthetic message", ""]
        with patch.dict("os.environ", {}, clear=True), patch.object(contact, "budget", contact.Budget(100, 1)), patch("smtplib.SMTP_SSL") as mock:
            self.assertEqual(contact.send(*args)["status"], "unavailable")
            for index, invalid in [(0, ""), (1, "invalid"), (1, "a@b.test\r\nBcc: other"), (2, "Unknown"), (3, "x\ny"), (4, "x"*3001), (5, "bot")]:
                fields = args.copy()
                fields[index] = invalid
                self.assertEqual(contact.send(*fields)["status"], "invalid")
            mock.assert_not_called()
            config = {"CONTACT_" + key: "example.invalid" for key in ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "FROM", "TO"]}
            config.update(CONTACT_ENABLED="1", CONTACT_FROM="sender@example.invalid", CONTACT_TO="owner@example.invalid")
            for override in [{"CONTACT_TO": "two@example.invalid, other@example.invalid"}, {"CONTACT_FROM": "missing-domain"}, {"CONTACT_SMTP_HOST": "https://example.invalid/path"}, {"CONTACT_SMTP_PORT": "0"}, {"CONTACT_TIMEOUT_SECONDS": "invalid"}]:
                with patch.dict("os.environ", config | override):
                    self.assertFalse(contact.enabled())
            with patch.dict("os.environ", config):
                send = mock.return_value.__enter__.return_value.send_message
                send.return_value = {}
                self.assertEqual(contact.send(*args)["status"], "accepted")
                letter = send.call_args.args[0]
                self.assertEqual(str(letter["Reply-To"]), args[1])
                self.assertEqual(str(letter["To"]), config["CONTACT_TO"])
                send.return_value = {"owner@example.invalid": (550, "rejected")}
                self.assertEqual(contact.send(*args)["status"], "failed")
                mock.side_effect = TimeoutError
                self.assertEqual(contact.send(*args)["status"], "failed")
            with patch.object(contact, "budget", contact.Budget(1, 1)):
                contact.send(*args)
                self.assertEqual(contact.send(*args)["status"], "rate_limited")

if __name__ == "__main__":
    unittest.main()
