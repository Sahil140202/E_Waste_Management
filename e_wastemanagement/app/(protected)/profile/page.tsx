"use client";

import { useState, useEffect } from 'react';
import { useGetCurrentUserQuery, useUpdateUserMutation } from '@/app/_api_query/userApi';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, User, Calendar, Mail, Edit3, KeyIcon, BadgeCheck, Sparkles, Lock, UserCheck } from 'lucide-react';

interface ProfileFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export default function ProfilePage() {
  const { data: userResponse, isLoading, isError, refetch } = useGetCurrentUserQuery();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [activeTab, setActiveTab] = useState('profile');
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  
  const form = useForm<ProfileFormValues>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  // Extract user data safely
  const userData = userResponse?.success && userResponse.data && !Array.isArray(userResponse.data) 
    ? userResponse.data 
    : null;

  // Handle the user data when it loads
  useEffect(() => {
    if (userData) {
      form.reset({
        name: userData.name || '',
        email: userData.email || '',
        password: '',
        confirmPassword: '',
      });
    }
  }, [userResponse, form]);

  const onSubmit = async (values: ProfileFormValues) => {
    if (values.password && values.password !== values.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (!userData) {
      toast.error('User data not available');
      return;
    }

    const updateData = {
      id: userData.id || '',
      name: values.name,
      email: values.email,
      ...(values.password ? { password: values.password } : {}),
    };

    try {
      const result = await updateUser(updateData).unwrap();
      if (result.success) {
        setShowSuccessAnimation(true);
        toast.success('Profile updated successfully');
        refetch(); // Refresh the user data after update
        
        // Hide success animation after 2 seconds
        setTimeout(() => {
          setShowSuccessAnimation(false);
        }, 2000);
      } else {
        toast.error(result.message || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('Something went wrong. Please try again.');
      console.error('Profile update error:', error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Loading state with better animation
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center"
        >
          <motion.div
            animate={{ 
              rotate: 360,
              borderRadius: ["50% 50% 50% 50%", "60% 40% 60% 40%", "40% 60% 40% 60%", "50% 50% 50% 50%"] 
            }}
            transition={{ 
              repeat: Infinity, 
              duration: 2,
              ease: "easeInOut" 
            }}
            className="w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-600 mb-4 flex items-center justify-center text-white"
          >
            <Spinner size="lg" className="text-white" />
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-lg font-medium text-gray-700"
          >
            Loading your profile...
          </motion.p>
        </motion.div>
      </div>
    );
  }

  // Error state with improved visuals
  if (isError) {
    return (
      <motion.div 
        className="flex flex-col items-center justify-center h-96"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          animate={{ 
            scale: [1, 1.02, 1],
            rotate: [0, 1, -1, 0],
          }}
          transition={{ 
            repeat: Infinity, 
            duration: 3,
          }}
          className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-6"
        >
          <Shield className="h-10 w-10" />
        </motion.div>
        <h2 className="text-2xl font-bold text-red-500 mb-4">Error loading profile</h2>
        <p className="text-gray-600 mb-6">Please try refreshing the page or contact support.</p>
        <motion.div
          whileHover={{ scale: 1.05, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)" }}
          whileTap={{ scale: 0.95 }}
        >
          <Button 
            onClick={() => refetch()} 
            className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg"
          >
            Refresh Data
          </Button>
        </motion.div>
      </motion.div>
    );
  }

  // No user data state
  if (!userData) {
    return (
      <motion.div 
        className="flex flex-col items-center justify-center h-96"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          animate={{ 
            y: [0, -10, 0],
          }}
          transition={{ 
            repeat: Infinity, 
            duration: 2,
          }}
          className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-500 mb-6"
        >
          <User className="h-10 w-10" />
        </motion.div>
        <h2 className="text-2xl font-bold text-yellow-600 mb-4">User data not available</h2>
        <p className="text-gray-600 mb-6">We couldn't find your profile information.</p>
        <motion.div
          whileHover={{ scale: 1.05, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)" }}
          whileTap={{ scale: 0.95 }}
        >
          <Button 
            onClick={() => refetch()} 
            className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white shadow-lg"
          >
            Try Again
          </Button>
        </motion.div>
      </motion.div>
    );
  }

  // Main profile content
  return (
    <div className="container max-w-4xl mx-auto py-8 px-4 relative overflow-hidden">
      {/* Enhanced background elements */}
      <div className="absolute -top-20 -right-20 w-80 h-80 bg-gradient-to-br from-purple-200 to-indigo-100 rounded-full blur-3xl opacity-50"></div>
      <div className="absolute top-40 -left-20 w-60 h-60 bg-gradient-to-tr from-pink-200 to-red-100 rounded-full blur-3xl opacity-40"></div>
      <div className="absolute -bottom-20 left-40 w-72 h-72 bg-gradient-to-tl from-blue-200 to-teal-100 rounded-full blur-3xl opacity-50"></div>
      
      {/* Animated particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(10)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 opacity-30"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.2, 0.5, 0.2],
              scale: [1, 1.2, 1],
            }}
            transition={{
              repeat: Infinity,
              duration: 3 + Math.random() * 5,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>
      
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center mb-8 relative"
      >
        <motion.h1 
          className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          My Profile
        </motion.h1>
        <motion.div 
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="ml-3"
        >
          <Sparkles className="h-6 w-6 text-yellow-400" />
        </motion.div>
        <motion.div 
          className="h-1 w-20 bg-gradient-to-r from-indigo-500 to-purple-500 mt-2 absolute bottom-0 left-0 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: 80 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        />
      </motion.div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile Summary Card - Enhanced */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="md:col-span-1 overflow-hidden relative bg-white/80 backdrop-blur-sm border border-indigo-100 shadow-lg">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 to-purple-50 z-0"></div>
            <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-r from-indigo-500 to-purple-600 z-0"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex flex-col items-center">
                <motion.div
                  whileHover={{ scale: 1.05, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  className="mb-4 mt-8"
                >
                  <div className="rounded-full p-1 bg-gradient-to-r from-indigo-500 to-purple-500 shadow-lg">
                    <Avatar className="h-24 w-24 border-4 border-white shadow-md">
                      <AvatarImage src="/api/placeholder/150/150" alt={userData.name} />
                      <AvatarFallback className="text-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                        {getInitials(userData.name)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </motion.div>
                <motion.h2 
                  className="text-xl font-bold"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {userData.name}
                </motion.h2>
                <motion.div 
                  className="flex items-center text-gray-500 mb-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <Mail className="h-4 w-4 mr-1 text-indigo-400" />
                  <p>{userData.email}</p>
                </motion.div>
                <motion.div 
                  className="flex items-center mt-2 bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-700 px-4 py-2 rounded-full text-sm shadow-sm"
                  whileHover={{ y: -3, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)" }}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                >
                  {userData.role === 'admin' ? (
                    <Shield className="h-4 w-4 mr-2 text-indigo-500" />
                  ) : (
                    <User className="h-4 w-4 mr-2 text-indigo-500" />
                  )}
                  {userData.role.charAt(0).toUpperCase() + userData.role.slice(1)}
                </motion.div>
              </div>
              
              <motion.div 
                className="mt-8 pt-6 border-t border-indigo-100"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <div className="flex items-center text-sm text-gray-500 mb-2">
                  <Calendar className="h-4 w-4 mr-2 text-indigo-400" />
                  <p>Account created</p>
                </div>
                <p className="font-medium ml-6 text-indigo-800">
                  {new Date(userData.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
                
                <motion.div 
                  className="mt-4 p-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg"
                  whileHover={{ scale: 1.02 }}
                >
                  <div className="flex items-start">
                    <UserCheck className="h-5 w-5 mr-2 text-green-500 mt-1" />
                    <div>
                      <h4 className="font-medium text-indigo-800">Account Status</h4>
                      <p className="text-sm text-gray-600">Active and in good standing</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Edit Profile Card - Enhanced */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="md:col-span-2"
        >
          <Card className="overflow-hidden bg-white/80 backdrop-blur-sm border border-indigo-100 shadow-lg">
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-50 to-indigo-50 z-0"></div>
            <CardHeader className="relative z-10 border-b border-indigo-100">
              <CardTitle className="flex items-center text-indigo-700">
                <Edit3 className="mr-2 h-5 w-5 text-indigo-500" />
                Edit Profile
              </CardTitle>
              <CardDescription className="text-indigo-400">
                Update your personal information and change your password.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10 pt-6">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="mb-6 grid grid-cols-2 gap-4 p-1 bg-indigo-50 rounded-lg">
                  <TabsTrigger 
                    value="profile" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-500 data-[state=active]:to-purple-500 data-[state=active]:text-white flex items-center justify-center rounded-md transition-all duration-300"
                  >
                    <User className="h-4 w-4 mr-2" />
                    Personal Info
                  </TabsTrigger>
                  <TabsTrigger 
                    value="password" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-500 data-[state=active]:to-purple-500 data-[state=active]:text-white flex items-center justify-center rounded-md transition-all duration-300"
                  >
                    <KeyIcon className="h-4 w-4 mr-2" />
                    Password
                  </TabsTrigger>
                </TabsList>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <AnimatePresence mode="wait">
                      {activeTab === 'profile' && (
                        <motion.div
                          key="profile"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ duration: 0.3 }}
                          className="space-y-6"
                        >
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center text-indigo-700">
                                  <User className="h-4 w-4 mr-2 text-indigo-500" />
                                  Name
                                </FormLabel>
                                <FormControl>
                                  <Input 
                                    {...field} 
                                    className="focus:ring-2 focus:ring-indigo-500/20 border-indigo-200 transition-all duration-300 bg-white/80" 
                                  />
                                </FormControl>
                                <FormMessage className="text-red-500" />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center text-indigo-700">
                                  <Mail className="h-4 w-4 mr-2 text-indigo-500" />
                                  Email
                                </FormLabel>
                                <FormControl>
                                  <Input 
                                    {...field} 
                                    type="email" 
                                    className="focus:ring-2 focus:ring-indigo-500/20 border-indigo-200 transition-all duration-300 bg-white/80" 
                                  />
                                </FormControl>
                                <FormMessage className="text-red-500" />
                              </FormItem>
                            )}
                          />
                        </motion.div>
                      )}
                      
                      {activeTab === 'password' && (
                        <motion.div
                          key="password"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ duration: 0.3 }}
                          className="space-y-6"
                        >
                          <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center text-indigo-700">
                                  <KeyIcon className="h-4 w-4 mr-2 text-indigo-500" />
                                  New Password
                                </FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Input 
                                      {...field} 
                                      type="password" 
                                      className="focus:ring-2 focus:ring-indigo-500/20 border-indigo-200 transition-all duration-300 bg-white/80 pl-10" 
                                    />
                                    <Lock className="h-4 w-4 text-indigo-400 absolute left-3 top-3" />
                                  </div>
                                </FormControl>
                                <FormDescription className="text-indigo-400">
                                  Leave blank if you don't want to change your password.
                                </FormDescription>
                                <FormMessage className="text-red-500" />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="confirmPassword"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center text-indigo-700">
                                  <Shield className="h-4 w-4 mr-2 text-indigo-500" />
                                  Confirm New Password
                                </FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Input 
                                      {...field} 
                                      type="password" 
                                      className="focus:ring-2 focus:ring-indigo-500/20 border-indigo-200 transition-all duration-300 bg-white/80 pl-10" 
                                    />
                                    <Lock className="h-4 w-4 text-indigo-400 absolute left-3 top-3" />
                                  </div>
                                </FormControl>
                                <FormMessage className="text-red-500" />
                              </FormItem>
                            )}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                    
                    <CardFooter className="px-0 pb-0 pt-4">
                      <motion.div
                        whileHover={{ scale: 1.02, boxShadow: "0 10px 15px -3px rgba(99, 102, 241, 0.3)" }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full"
                      >
                        <Button 
                          type="submit" 
                          className="relative overflow-hidden w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-md"
                          disabled={isUpdating}
                        >
                          {isUpdating ? (
                            <motion.div 
                              className="flex items-center"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                            >
                              <Spinner className="mr-2" size="sm" />
                              Saving...
                            </motion.div>
                          ) : (
                            <>Save Changes</>
                          )}
                          <AnimatePresence>
                            {showSuccessAnimation && (
                              <motion.div 
                                className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center"
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 1.5, opacity: 0 }}
                                transition={{ duration: 0.5 }}
                              >
                                <BadgeCheck className="text-white h-5 w-5 mr-2" />
                                <span>Saved!</span>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </Button>
                      </motion.div>
                    </CardFooter>
                  </form>
                </Form>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>
      </div>
      
      {/* Success Animation - Enhanced */}
      <AnimatePresence>
        {showSuccessAnimation && (
          <motion.div
            className="fixed inset-0 flex items-center justify-center bg-indigo-900/30 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl p-10 shadow-2xl"
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1,
                  rotate: [0, 10, -10, 0]
                }}
                transition={{ 
                  duration: 0.5,
                  rotate: { delay: 0.2, duration: 0.5 }
                }}
                className="relative"
              >
                <motion.div
                  className="absolute -inset-4 rounded-full opacity-30 bg-gradient-to-r from-green-400 to-emerald-400 blur-lg"
                  animate={{ 
                    scale: [1, 1.2, 1],
                  }}
                  transition={{ 
                    repeat: 2,
                    duration: 1,
                  }}
                />
                <BadgeCheck className="h-20 w-20 text-green-500" />
              </motion.div>
              <motion.h3
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mt-4 text-xl font-bold text-center text-gray-800"
              >
                Profile Updated!
              </motion.h3>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-gray-500 text-center mt-2"
              >
                Your changes have been saved successfully
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}