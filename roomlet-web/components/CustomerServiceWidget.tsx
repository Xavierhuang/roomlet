'use client'

import { useState } from 'react'
import { MessageCircle, X, Mail, Phone, Send, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

const SUPPORT_EMAIL = 'hhuangweijia@gmail.com'
const SUPPORT_PHONE = '+15167364590'
const WHATSAPP_NUMBER = '+15167364590'

const FAQ_QUESTIONS = [
  {
    question: 'How do I list my room?',
    answer: 'Click on "List Your Room" in the navigation menu, fill in the room details, upload photos, and submit. Renters will be able to see and contact you about your room.',
  },
  {
    question: 'How do I find a room?',
    answer: 'Use the "Browse Rooms" section to search for available rooms by location, price, bedrooms, and amenities. You can filter results to find the perfect room for you.',
  },
  {
    question: 'How does payment work?',
    answer: 'Roomlet is a free marketplace where renters and room owners connect directly. Payment arrangements are made between you and the room owner. If you need us to vouch for your deal, please contact us.',
  },
  {
    question: 'How do I verify my account?',
    answer: 'Go to your dashboard and click "Verify Account". You\'ll need to upload a valid ID document for verification.',
  },
  {
    question: 'Can I message room owners directly?',
    answer: 'Yes! You can message any room owner directly from their room listing page. Click the "Message" or "Contact Owner" button to start a conversation.',
  },
  {
    question: 'Can Roomlet vouch for my deal?',
    answer: 'Roomlet is a free marketplace where renters and room owners connect directly. If you\'d like us to vouch for your deal or provide additional support, please reach out to us through this widget.',
  },
]

export function CustomerServiceWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [showFAQ, setShowFAQ] = useState(true)
  const [showContactForm, setShowContactForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      return
    }

    setIsSubmitting(true)
    try {
      // Create mailto link with pre-filled content
      const subject = encodeURIComponent(`Support Request from ${formData.name}`)
      const body = encodeURIComponent(
        `Name: ${formData.name}\nEmail: ${formData.email}\n\nMessage:\n${formData.message}`
      )
      window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
      
      // Reset form after a delay
      setTimeout(() => {
        setFormData({ name: '', email: '', message: '' })
        setShowContactForm(false)
        setShowFAQ(true)
        setIsSubmitting(false)
      }, 500)
    } catch (error) {
      console.error('Error opening email client:', error)
      setIsSubmitting(false)
    }
  }

  const handlePhoneClick = () => {
    window.location.href = `tel:${SUPPORT_PHONE}`
  }

  const handleWhatsAppClick = () => {
    // Format number for WhatsApp (remove + and spaces)
    const whatsappNumber = WHATSAPP_NUMBER.replace(/[+\s]/g, '')
    window.open(`https://wa.me/${whatsappNumber}`, '_blank')
  }

  const handleEmailClick = () => {
    window.location.href = `mailto:${SUPPORT_EMAIL}`
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 bg-[#FF6B35] hover:bg-[#E55A2B] text-gray-900 rounded-full p-4 shadow-lg transition-all hover:scale-110 flex items-center justify-center"
        aria-label="Open customer service"
      >
        <MessageCircle className="w-6 h-6" />
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] bg-card rounded-lg shadow-2xl border border-border flex flex-col max-h-[600px]">
      {/* Header */}
      <div className="bg-[#FF6B35] px-4 py-3 rounded-t-lg flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">Customer Support</h3>
          <p className="text-xs text-gray-700">Free marketplace • Need us to vouch for your deal? Reach out!</p>
        </div>
        <button
          onClick={() => {
            setIsOpen(false)
            setShowFAQ(true)
            setShowContactForm(false)
          }}
          className="text-gray-900 hover:text-gray-700 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {showFAQ && !showContactForm && (
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Frequently Asked Questions</h4>
              <div className="space-y-3">
                {FAQ_QUESTIONS.map((faq, index) => (
                  <div key={index} className="border-b border-gray-200 pb-3 last:border-0">
                    <button
                      onClick={() => {
                        const answer = document.getElementById(`answer-${index}`)
                        if (answer) {
                          answer.classList.toggle('hidden')
                        }
                      }}
                      className="w-full text-left font-medium text-gray-900 hover:text-[#E55A2B] transition-colors flex items-center justify-between"
                    >
                      <span>{faq.question}</span>
                      <span className="text-gray-400">▼</span>
                    </button>
                    <p id={`answer-${index}`} className="mt-2 text-sm text-gray-600 hidden">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <h4 className="font-semibold text-gray-900 mb-2">Contact Us</h4>
              <p className="text-xs text-gray-600 mb-3">
                Need us to vouch for your deal? Reach out via any method below.
              </p>
              <div className="space-y-2">
                <button
                  onClick={handleEmailClick}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>{SUPPORT_EMAIL}</span>
                </button>
                <button
                  onClick={handlePhoneClick}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>{SUPPORT_PHONE}</span>
                </button>
                <button
                  onClick={handleWhatsAppClick}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp: {WHATSAPP_NUMBER}</span>
                </button>
                <Button
                  onClick={() => {
                    setShowContactForm(true)
                    setShowFAQ(false)
                  }}
                  className="w-full mt-2 bg-[#FF6B35] hover:bg-[#E55A2B] text-gray-900"
                >
                  Send us a message
                </Button>
              </div>
            </div>
          </div>
        )}

        {showContactForm && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Your name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="your@email.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <Textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="How can we help you?"
                rows={4}
                required
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowContactForm(false)
                  setShowFAQ(true)
                }}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-[#FF6B35] hover:bg-[#E55A2B] text-gray-900"
              >
                <Send className="w-4 h-4 mr-2" />
                Send
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

