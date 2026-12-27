import openai
import os
import json
import urllib.request
from typing import Tuple
from dotenv import load_dotenv

load_dotenv()


class ChatbotService:
    def __init__(self):
        api_key = os.getenv("OPENAI_API_KEY")
        self.client = openai.OpenAI(api_key=api_key) if (api_key and api_key != "demo") else None
        self.faq_keywords = {
            "password": "To reset your password, click 'Forgot Password' on the login page and follow the instructions sent to your email.",
            "account": "For account-related issues, please check your profile settings or contact support.",
            "billing": "For billing questions, please check your account dashboard or contact our billing department.",
            "refund": "Refund requests are processed within 5-7 business days. Please provide your order number.",
            "shipping": "Standard shipping takes 3-5 business days. Express shipping takes 1-2 business days.",
            "return": "Items can be returned within 30 days of purchase. Please ensure items are in original condition.",
        }

    def _ask_gemini(self, message: str) -> str:
        gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not gemini_key or gemini_key == "demo":
            return ""
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={gemini_key}"
        prompt = (
            "You are a helpful customer support assistant. Provide concise, helpful responses. "
            "If you cannot answer a question or if it requires human intervention, respond with "
            "'ESCALATE:' followed by a brief explanation.\n\nUser: " + message
        )
        payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
        req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()

    async def get_response(self, message: str) -> Tuple[str, bool]:
        """
        Get chatbot response and determine if escalation is needed.
        Returns (response_text, should_escalate)
        """
        message_lower = message.lower()

        for keyword, response in self.faq_keywords.items():
            if keyword in message_lower:
                return response, False

        # Try free Gemini API if configured
        if os.getenv("GEMINI_API_KEY"):
            try:
                bot_response = self._ask_gemini(message)
                if bot_response:
                    if bot_response.startswith("ESCALATE:"):
                        reason = bot_response.replace("ESCALATE:", "").strip()
                        return (
                            f"I've created a support ticket for you and our team will get back to you soon. Reason: {reason}",
                            True,
                        )
                    return bot_response, False
            except Exception as e:
                print(f"Gemini API error: {e}")

        # Try OpenAI API if configured
        if self.client:
            try:
                response = self.client.chat.completions.create(
                    model="gpt-3.5-turbo",
                    messages=[
                        {
                            "role": "system",
                            "content": "You are a helpful customer support assistant. Provide concise, helpful responses. If you cannot answer a question or if it requires human intervention, respond with 'ESCALATE:' followed by a brief explanation.",
                        },
                        {"role": "user", "content": message},
                    ],
                    max_tokens=150,
                    temperature=0.7,
                )
                bot_response = response.choices[0].message.content.strip()
                if bot_response.startswith("ESCALATE:"):
                    escalation_reason = bot_response.replace("ESCALATE:", "").strip()
                    return (
                        f"I'm not able to help with that specific question. I've created a support ticket for you and our team will get back to you soon. Reason: {escalation_reason}",
                        True,
                    )
                return bot_response, False
            except Exception as e:
                print(f"OpenAI API error: {e}")

        return (
            "I couldn't find an instant answer for that, so I've created a support ticket for our team to follow up with you shortly.",
            True,
        )
