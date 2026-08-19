import { GoogleLogin } from '@react-oauth/google';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = "https://outbox-backend-0tgm.onrender.com/api";

export default function Login() {
  const navigate = useNavigate();

  const handleSuccess = async (credentialResponse: any) => {
    try {
      const token = credentialResponse.credential;
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      const userInfo = JSON.parse(jsonPayload);

      const res = await axios.post(`${API_BASE_URL}/auth`, {
        googleId: userInfo.sub,
        email: userInfo.email,
        name: userInfo.name,
        avatar: userInfo.picture,
      });

      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Login error:', error);
      alert('Login failed! Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">Login</h1>
        
        {/* The Official Unblockable Google Button */}
        <div className="flex justify-center mb-6">
          <GoogleLogin 
            onSuccess={handleSuccess}
            onError={() => alert('Google Login Failed')}
            theme="outline"
            size="large"
            width="100%"
          />
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-px bg-gray-100"></div>
          <span className="text-sm text-gray-400">or sign up through email</span>
          <div className="flex-1 h-px bg-gray-100"></div>
        </div>

        <div className="space-y-4 mb-6">
          <input type="email" placeholder="Email ID" className="w-full px-4 py-3 bg-[#F8F9FA] border border-gray-50 rounded-md" />
          <input type="password" placeholder="Password" className="w-full px-4 py-3 bg-[#F8F9FA] border border-gray-50 rounded-md" />
        </div>

        <button type="button" className="w-full bg-[#00A859] text-white py-3 rounded-md font-medium hover:bg-green-700">
          Login
        </button>
      </div>
    </div>
  );
}