import { useGoogleLogin } from '@react-oauth/google';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = "https://outbox-backend-0tgm.onrender.com/api";

export default function Login() {
  const navigate = useNavigate();

  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        console.log("OAuth token received:", tokenResponse);
        
        // 1. Get user details from Google
        const userInfo = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });

        // 2. Send to backend database
        const res = await axios.post(`${API_BASE_URL}/auth`, {
          googleId: userInfo.data.sub,
          email: userInfo.data.email,
          name: userInfo.data.name,
          avatar: userInfo.data.picture,
        });

        // 3. Save to storage & navigate
        localStorage.setItem('user', JSON.stringify(res.data.user));
        navigate('/dashboard');
      } catch (error: any) {
        console.error('Login backend error:', error);
        alert('Login failed: ' + (error.response?.data?.error || error.message));
      }
    },
    onError: (errorResponse) => {
      console.error('Google Popup Error:', errorResponse);
      alert('Google Login popup failed: ' + JSON.stringify(errorResponse));
    }
  });

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">Login</h1>
        
        <button 
          onClick={() => login()}
          type="button"
          className="w-full flex items-center justify-center gap-3 bg-[#E8F5E9] text-gray-800 py-3 rounded-md font-medium hover:bg-[#C8E6C9] transition-colors mb-6 cursor-pointer"
        >
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
          Login with Google
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-px bg-gray-100"></div>
          <span className="text-sm text-gray-400">or sign up through email</span>
          <div className="flex-1 h-px bg-gray-100"></div>
        </div>

        <div className="space-y-4 mb-6">
          <input 
            type="email" 
            placeholder="Email ID" 
            className="w-full px-4 py-3 bg-[#F8F9FA] border border-gray-50 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00A859]"
          />
          <input 
            type="password" 
            placeholder="Password" 
            className="w-full px-4 py-3 bg-[#F8F9FA] border border-gray-50 rounded-md focus:outline-none focus:ring-2 focus:ring-[#00A859]"
          />
        </div>

        <button 
          onClick={() => login()}
          type="button"
          className="w-full bg-[#00A859] text-white py-3 rounded-md font-medium hover:bg-green-700 transition-colors cursor-pointer"
        >
          Login
        </button>
      </div>
    </div>
  );
}