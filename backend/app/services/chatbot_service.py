import openai
import os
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
            "return": "Items can be returned within 30 days of purchase. Please ensure items are in original condition."
        }
    
    async def get_response(self, message: str) -> Tuple[str, bool]:
        """
        Get chatbot response and determine if escalation is needed.
        Returns (response_text, should_escalate)
        """
        message_lower = message.lower()
        
        # Check for FAQ matches
        for keyword, response in self.faq_keywords.items():
            if keyword in message_lower:
                return response, False
        
        # Try OpenAI API if available
        if os.getenv("OPENAI_API_KEY"):
            try:
                response = self.client.chat.completions.create(
                    model="gpt-3.5-turbo",
                    messages=[
                        {
                            "role": "system",
                            "content": "You are a helpful customer support assistant. Provide concise, helpful responses. If you cannot answer a question or if it requires human intervention, respond with 'ESCALATE:' followed by a brief explanation."
                        },
                        {"role": "user", "content": message}
                    ],
                    max_tokens=150,
                    temperature=0.7
                )
                
                bot_response = response.choices[0].message.content.strip()
                
                # Check if escalation is needed
                if bot_response.startswith("ESCALATE:"):
                    escalation_reason = bot_response.replace("ESCALATE:", "").strip()
                    return f"I'm not able to help with that specific question. I've created a support ticket for you and our team will get back to you soon. Reason: {escalation_reason}", True
                
                return bot_response, False
                
            except Exception as e:
                print(f"OpenAI API error: {e}")
                # Fall through to escalation
        
        # Default escalation response
        return "I'm not sure how to help with that. I've created a support ticket for you and our team will get back to you soon.", True