import { useState, useRef, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const CATEGORIES = ['Pothole', 'Garbage', 'Streetlight', 'Water Leak', 'Other'];

function ChatUI() {
  const [messages, setMessages] = useState([
    {
      type: 'bot',
      text: '👋 Hello! I\'m your Civic Assistant. I\'m here to help you report civic issues in your area. What problem would you like to report today?'
    }
  ]);
  const [step, setStep] = useState('category'); // category, image, description, location
  const [formData, setFormData] = useState({
    category: '',
    image: null,
    description: '',
    latitude: null,
    longitude: null
  });
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (type, text) => {
    setMessages(prev => [...prev, { type, text }]);
  };

  const handleCategorySelect = (category) => {
    setFormData(prev => ({ ...prev, category }));
    addMessage('user', `I want to report: ${category}`);
    setTimeout(() => {
      addMessage('bot', '📸 Great! Please upload a photo of the issue.');
      setStep('image');
    }, 500);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, image: reader.result }));
        addMessage('user', '🖼️ Image uploaded');
        setTimeout(() => {
          addMessage('bot', '✍️ Please provide a brief description of the issue.');
          setStep('description');
        }, 500);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDescriptionSubmit = (desc) => {
    if (!desc.trim()) return;
    setFormData(prev => ({ ...prev, description: desc }));
    addMessage('user', desc);
    setTimeout(() => {
      addMessage('bot', '📍 Getting your location...');
      getLocation();
    }, 500);
  };

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setFormData(prev => ({ ...prev, latitude, longitude }));
          addMessage('bot', `✅ Location captured: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          setTimeout(() => {
            submitIssue(latitude, longitude);
          }, 500);
        },
        (error) => {
          addMessage('bot', '❌ Could not get location. Using default coordinates.');
          const lat = 28.6139; // Delhi default
          const lng = 77.2090;
          setFormData(prev => ({ ...prev, latitude: lat, longitude: lng }));
          setTimeout(() => {
            submitIssue(lat, lng);
          }, 500);
        }
      );
    }
  };

  const submitIssue = async (lat, lng) => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/issues`, {
        category: formData.category,
        description: formData.description,
        image: formData.image,
        latitude: lat,
        longitude: lng
      });

      if (response.data.success) {
        addMessage('bot', '🎉 Success! Your issue has been reported and assigned to the appropriate department. Our team will review it shortly. Thank you for making your city better!');
        
        // Reset after 3 seconds
        setTimeout(() => {
          setMessages([
            {
              type: 'bot',
              text: '👋 Would you like to report another issue?'
            }
          ]);
          setFormData({
            category: '',
            image: null,
            description: '',
            latitude: null,
            longitude: null
          });
          setStep('category');
        }, 3000);
      }
    } catch (error) {
      addMessage('bot', '❌ Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full max-w-4xl mx-auto flex flex-col">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 hide-scrollbar">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex animate-slide-up ${
              msg.type === 'bot' ? 'justify-start' : 'justify-end'
            }`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.type === 'bot'
                  ? 'bg-white/10 backdrop-blur-md text-white border border-white/20'
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
              }`}
            >
              <p className="text-sm leading-relaxed">{msg.text}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl px-4 py-3 border border-white/20">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce delay-100"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-black/30 backdrop-blur-md border-t border-white/10">
        {step === 'category' && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategorySelect(cat)}
                className="px-4 py-3 bg-white/10 hover:bg-purple-600 border border-white/20 rounded-xl text-white font-medium transition-all transform hover:scale-105"
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {step === 'image' && (
          <div className="flex items-center space-x-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-purple-500/50 transition-all"
            >
              📸 Upload Photo
            </button>
          </div>
        )}

        {step === 'description' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const desc = e.target.description.value;
              handleDescriptionSubmit(desc);
              e.target.reset();
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              name="description"
              placeholder="Describe the issue..."
              className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              autoFocus
            />
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-purple-500/50 transition-all"
            >
              Send
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default ChatUI;