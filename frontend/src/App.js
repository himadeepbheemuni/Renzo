import { useState, useEffect } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Input } from "./components/ui/input";
import { Textarea } from "./components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "./components/ui/avatar";
import { Progress } from "./components/ui/progress";
import { 
  Music, Users, Star, TrendingUp, Mic, Guitar, Heart, Search, Play, UserPlus, Calendar, Award,
  Upload, Video, Eye, ThumbsUp, Home, BarChart3, Settings, LogOut, Plus, Trash2
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Helper function to check if user is logged in
const isLoggedIn = () => {
  return !!localStorage.getItem('token');
};

const HomePage = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authType, setAuthType] = useState('login');

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      email: formData.get('email'),
      password: formData.get('password'),
      name: formData.get('name'),
      talent: formData.get('talent')
    };

    try {
      const endpoint = authType === 'login' ? '/auth/login' : '/auth/register';
      const response = await axios.post(`${API}${endpoint}`, data);
      localStorage.setItem('token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      setShowAuthModal(false);
      window.location.reload();
    } catch (e) {
      console.error('Auth error:', e);
      alert('Authentication failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50">
      {/* Hero Section */}
      <section id="home" className="pt-16 min-h-screen flex items-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-100/20 to-red-100/20" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className={`transform transition-all duration-1000 ${isVisible ? 'translate-x-0 opacity-100' : '-translate-x-12 opacity-0'}`}>
              <Badge className="mb-6 bg-orange-100 text-orange-800 hover:bg-orange-200 px-4 py-2">
                <Star className="w-4 h-4 mr-2" />
                Turn Your Passion Into Profession
              </Badge>
              <h1 className="text-5xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight">
                Showcase Your
                <span className="block bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                  Talent
                </span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed max-w-lg">
                Upload your performances, connect with fellow artists, and build your musical career. 
                Join thousands of singers, dancers, and musicians finding their stage.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                {isLoggedIn() ? (
                  <Link to="/feed">
                    <Button 
                      size="lg" 
                      className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
                    >
                      <Play className="w-5 h-5 mr-2" />
                      Explore Feed
                    </Button>
                  </Link>
                ) : (
                  <Button 
                    size="lg" 
                    className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
                    onClick={() => setShowAuthModal(true)}
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Your Journey
                  </Button>
                )}
                <Link to="/feed">
                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="border-2 border-orange-300 text-orange-700 hover:bg-orange-50 shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    <Search className="w-5 h-5 mr-2" />
                    Explore Talents
                  </Button>
                </Link>
              </div>
            </div>
            <div className={`transform transition-all duration-1000 delay-300 ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-12 opacity-0'}`}>
              <div className="relative">
                <img 
                  src="https://images.unsplash.com/photo-1727831140213-18650ae7ef36" 
                  alt="Talented musician performing" 
                  className="rounded-2xl shadow-2xl w-full h-[500px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-2xl" />
                <div className="absolute bottom-6 left-6 text-white">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-sm font-medium">Live Performance</span>
                  </div>
                  <p className="text-lg font-semibold">Discover Amazing Talent</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Auth Modal */}
      <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl font-bold text-gray-800">
              {authType === 'login' ? 'Welcome Back' : 'Join Renzo'}
            </DialogTitle>
          </DialogHeader>
          <Tabs value={authType} onValueChange={setAuthType} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Sign Up</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form onSubmit={handleAuth} className="space-y-4">
                <Input name="email" type="email" placeholder="Email" required />
                <Input name="password" type="password" placeholder="Password" required />
                <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-500">
                  Login
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="register">
              <form onSubmit={handleAuth} className="space-y-4">
                <Input name="name" placeholder="Full Name" required />
                <Input name="email" type="email" placeholder="Email" required />
                <Input name="password" type="password" placeholder="Password" required />
                <Input name="talent" placeholder="Your Talent (Singer, Dancer, etc.)" required />
                <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-500">
                  Create Account
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const FeedPage = () => {
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [likedPerformances, setLikedPerformances] = useState(new Set());

  useEffect(() => {
    fetchPerformances();
  }, []);

  const fetchPerformances = async () => {
    try {
      const response = await axios.get(`${API}/performances`);
      setPerformances(response.data);
    } catch (error) {
      console.error('Error fetching performances:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (performanceId) => {
    if (!isLoggedIn()) {
      alert('Please login to like performances');
      return;
    }

    try {
      const response = await axios.post(
        `${API}/performances/${performanceId}/like`,
        {},
        { headers: getAuthHeaders() }
      );
      
      // Update local state
      const newLikedPerformances = new Set(likedPerformances);
      if (response.data.liked) {
        newLikedPerformances.add(performanceId);
      } else {
        newLikedPerformances.delete(performanceId);
      }
      setLikedPerformances(newLikedPerformances);
      
      // Update performance likes count in local state
      setPerformances(prev => 
        prev.map(perf => 
          perf.id === performanceId 
            ? { ...perf, likes: response.data.liked ? perf.likes + 1 : perf.likes - 1 }
            : perf
        )
      );
    } catch (error) {
      console.error('Error liking performance:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading performances...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Talent Feed</h1>
          <p className="text-gray-600">Discover amazing performances from talented artists</p>
        </div>

        {performances.length === 0 ? (
          <div className="text-center py-12">
            <Video className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No performances yet</h3>
            <p className="text-gray-600 mb-6">Be the first to share your talent!</p>
            {isLoggedIn() && (
              <Link to="/dashboard">
                <Button className="bg-gradient-to-r from-orange-500 to-red-500">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Performance
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {performances.map((performance) => (
              <Card key={performance.id} className="overflow-hidden hover:shadow-xl transition-shadow duration-300">
                <div className="relative aspect-video bg-gray-900">
                  {performance.video_url ? (
                    <video
                      className="w-full h-full object-cover"
                      controls
                      preload="metadata"
                      poster={performance.thumbnail_url ? `${BACKEND_URL}${performance.thumbnail_url}` : undefined}
                    >
                      <source src={`${BACKEND_URL}${performance.video_url}`} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  ) : performance.thumbnail_url ? (
                    <img
                      src={`${BACKEND_URL}${performance.thumbnail_url}`}
                      alt={performance.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Video className="w-16 h-16 text-gray-500" />
                    </div>
                  )}
                </div>
                
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-lg text-gray-900 mb-1">{performance.title}</h3>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <span>{performance.user_name}</span>
                        <span>•</span>
                        <Badge variant="secondary" className="text-xs">
                          {performance.user_talent}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  {performance.description && (
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">{performance.description}</p>
                  )}
                  
                  {performance.tags && performance.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {performance.tags.map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <Eye className="w-4 h-4" />
                        <span>{performance.views}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <ThumbsUp className="w-4 h-4" />
                        <span>{performance.likes}</span>
                      </div>
                    </div>
                    
                    <Button
                      size="sm"
                      variant={likedPerformances.has(performance.id) ? "default" : "outline"}
                      onClick={() => handleLike(performance.id)}
                      className={likedPerformances.has(performance.id) 
                        ? "bg-red-500 hover:bg-red-600 text-white" 
                        : "hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                      }
                    >
                      <Heart className={`w-4 h-4 mr-1 ${likedPerformances.has(performance.id) ? 'fill-current' : ''}`} />
                      Like
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({});
  const [myPerformances, setMyPerformances] = useState([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/');
      return;
    }
    
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    
    fetchDashboardData();
  }, [navigate]);

  const fetchDashboardData = async () => {
    try {
      const headers = getAuthHeaders();
      const [statsRes, performancesRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`, { headers }),
        axios.get(`${API}/performances/my`, { headers })
      ]);
      
      setStats(statsRes.data);
      setMyPerformances(performancesRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setUploading(true);
    setUploadProgress(0);
    
    const formData = new FormData(e.target);
    const title = formData.get('title');
    const description = formData.get('description');
    const tags = formData.get('tags');
    const videoFile = formData.get('video');
    const thumbnailFile = formData.get('thumbnail');

    try {
      let videoUrl = null;
      let thumbnailUrl = null;

      // Upload video if provided
      if (videoFile && videoFile.size > 0) {
        setUploadProgress(25);
        const videoFormData = new FormData();
        videoFormData.append('file', videoFile);
        
        const videoResponse = await axios.post(`${API}/upload/video`, videoFormData, {
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
          }
        });
        videoUrl = videoResponse.data.video_url;
      }

      // Upload thumbnail if provided
      if (thumbnailFile && thumbnailFile.size > 0) {
        setUploadProgress(50);
        const thumbnailFormData = new FormData();
        thumbnailFormData.append('file', thumbnailFile);
        
        const thumbnailResponse = await axios.post(`${API}/upload/thumbnail`, thumbnailFormData, {
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
          }
        });
        thumbnailUrl = thumbnailResponse.data.thumbnail_url;
      }

      setUploadProgress(75);

      // Create performance
      const performanceData = new FormData();
      performanceData.append('title', title);
      performanceData.append('description', description || '');
      performanceData.append('tags', tags || '');
      if (videoUrl) performanceData.append('video_url', videoUrl);
      if (thumbnailUrl) performanceData.append('thumbnail_url', thumbnailUrl);

      await axios.post(`${API}/performances`, performanceData, {
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'multipart/form-data'
        }
      });

      setUploadProgress(100);
      setShowUploadModal(false);
      fetchDashboardData(); // Refresh data
      
      // Reset form
      e.target.reset();
    } catch (error) {
      console.error('Error uploading performance:', error);
      alert('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeletePerformance = async (performanceId) => {
    if (!confirm('Are you sure you want to delete this performance?')) {
      return;
    }

    try {
      await axios.delete(`${API}/performances/${performanceId}`, {
        headers: getAuthHeaders()
      });
      
      // Remove from local state
      setMyPerformances(prev => prev.filter(perf => perf.id !== performanceId));
      fetchDashboardData(); // Refresh stats
    } catch (error) {
      console.error('Error deleting performance:', error);
      alert('Failed to delete performance. Please try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user.name}!</p>
          </div>
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => setShowUploadModal(true)}
              className="bg-gradient-to-r from-orange-500 to-red-500"
            >
              <Plus className="w-4 h-4 mr-2" />
              Upload Performance
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Performances</CardTitle>
              <Video className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_performances || 0}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Views</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_views || 0}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Likes</CardTitle>
              <Heart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_likes || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* My Performances */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">My Performances</h2>
          </div>
          
          {myPerformances.length === 0 ? (
            <Card className="p-12 text-center">
              <Video className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No performances yet</h3>
              <p className="text-gray-600 mb-6">Upload your first performance to get started!</p>
              <Button 
                onClick={() => setShowUploadModal(true)}
                className="bg-gradient-to-r from-orange-500 to-red-500"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Performance
              </Button>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myPerformances.map((performance) => (
                <Card key={performance.id} className="overflow-hidden">
                  <div className="relative aspect-video bg-gray-900">
                    {performance.video_url ? (
                      <video
                        className="w-full h-full object-cover"
                        controls
                        preload="metadata"
                        poster={performance.thumbnail_url ? `${BACKEND_URL}${performance.thumbnail_url}` : undefined}
                      >
                        <source src={`${BACKEND_URL}${performance.video_url}`} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    ) : performance.thumbnail_url ? (
                      <img
                        src={`${BACKEND_URL}${performance.thumbnail_url}`}
                        alt={performance.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Video className="w-16 h-16 text-gray-500" />
                      </div>
                    )}
                    
                    <div className="absolute top-2 right-2">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeletePerformance(performance.id)}
                        className="bg-red-500/80 hover:bg-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-lg text-gray-900 mb-2">{performance.title}</h3>
                    {performance.description && (
                      <p className="text-gray-600 text-sm mb-3">{performance.description}</p>
                    )}
                    
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-1">
                          <Eye className="w-4 h-4" />
                          <span>{performance.views}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Heart className="w-4 h-4" />
                          <span>{performance.likes}</span>
                        </div>
                      </div>
                      <span className="text-xs">
                        {new Date(performance.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-800">
              Upload Performance
            </DialogTitle>
          </DialogHeader>
          
          {uploading && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Uploading...</span>
                <span className="text-sm text-gray-600">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="w-full" />
            </div>
          )}
          
          <form onSubmit={handleUpload} className="space-y-4">
            <Input
              name="title"
              placeholder="Performance Title"
              required
              disabled={uploading}
            />
            
            <Textarea
              name="description"
              placeholder="Description (optional)"
              rows={3}
              disabled={uploading}
            />
            
            <Input
              name="tags"
              placeholder="Tags (comma separated, e.g. singing, pop, acoustic)"
              disabled={uploading}
            />
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Video File
              </label>
              <Input
                name="video"
                type="file"
                accept="video/*"
                disabled={uploading}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Thumbnail Image (optional)
              </label>
              <Input
                name="thumbnail"
                type="file"
                accept="image/*"
                disabled={uploading}
              />
            </div>
            
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-orange-500 to-red-500"
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Performance
                </>
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Navigation = () => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  return (
    <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-orange-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <Music className="h-8 w-8 text-orange-600" />
            <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              Renzo
            </span>
          </Link>
          
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
              <Home className="w-4 h-4 inline mr-1" />
              Home
            </Link>
            <Link to="/feed" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
              <Video className="w-4 h-4 inline mr-1" />
              Feed
            </Link>
            {user && (
              <Link to="/dashboard" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
                <BarChart3 className="w-4 h-4 inline mr-1" />
                Dashboard
              </Link>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-orange-100 text-orange-700">
                    {user.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:block text-sm font-medium text-gray-700">
                  {user.name}
                </span>
              </div>
            ) : (
              <Link to="/">
                <Button className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-lg hover:shadow-xl transition-all duration-300">
                  Get Started
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Navigation />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;