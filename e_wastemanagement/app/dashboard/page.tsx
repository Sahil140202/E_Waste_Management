"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  BarChart, LineChart, Recycle, Truck, 
  CreditCard as PaymentIcon, LayoutDashboard as DashboardIcon, 
  User as Person, Settings, LogOut, Percent as Discount, Truck as LocalShipping
} from "lucide-react";

interface User {
  name: string;
  role: "Customer" | "Company" | "Pickup Person";
}

interface Coupon {
  code: string;
  discount: number;
}

interface Payment {
  id: string;
  amount: number;
  status: "pending" | "completed" | "failed";
  date: string;
}

interface Pickup {
  id: string;
  address: string;
  status: "scheduled" | "in-progress" | "completed" | "cancelled";
  date: string;
  customerName?: string;
  items?: string[];
}

interface Stats {
  totalCollected: number;
  recycledPercentage: number;
}

const Dashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [data, setData] = useState<{ 
    coupons: Coupon[]; 
    payments: Payment[]; 
    pickups: Pickup[];
    stats: Stats;
  }>({ 
    coupons: [], 
    payments: [], 
    pickups: [],
    stats: { totalCollected: 0, recycledPercentage: 0 }
  });
  
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  
  const router = useRouter();

  useEffect(() => {
    const storedUser = typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (!storedUser) {
      router.push("/login");
    } else {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchDashboardData(parsedUser.role);
    }
  }, [router]);

  const fetchDashboardData = async (role: string) => {
    try {
      // Mock data - in a real app, this would fetch from API endpoints
      const pickups = [
        { id: "PK001", address: "123 Green St", status: "completed" as "completed", date: "2025-03-20", customerName: "John Doe", items: ["TV", "Computer"] },
        { id: "PK002", address: "456 Eco Ave", status: "scheduled" as "scheduled", date: "2025-03-25", customerName: "Jane Smith", items: ["Printer", "Phone"] },
        { id: "PK003", address: "789 Recycle Rd", status: "in-progress" as "in-progress", date: "2025-03-22", customerName: "Sam Green", items: ["Battery", "Laptop"] }
      ];
      
      const coupons = [
        { code: "ECO25", discount: 25 },
        { code: "GREEN10", discount: 10 }
      ];
      
      const payments = [
        { id: "PAY001", amount: 150, status: "completed" as "completed", date: "2025-03-15" },
        { id: "PAY002", amount: 200, status: "pending" as "pending", date: "2025-03-21" }
      ];
      
      setData({
        pickups,
        coupons,
        payments,
        stats: { totalCollected: 2540, recycledPercentage: 85 }
      });
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'in-progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getFilteredPickups = () => {
    let filtered = [...data.pickups];
    
    if (filterStatus !== "all") {
      filtered = filtered.filter(item => item.status === filterStatus);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(item => 
        item.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.customerName && item.customerName.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    return filtered;
  };

  if (!user) return (
    <div className="flex h-screen items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50">
      
      {/* Sidebar */}
      <nav className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-green-800 text-white p-4 transition-all duration-300 flex flex-col`}>
        <div className="flex items-center mb-6">
          {sidebarOpen ? (
            <h2 className="text-xl font-bold">E-Waste Manager</h2>
          ) : (
            <Recycle size={24} />
          )}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="ml-auto text-white">
            {sidebarOpen ? "←" : "→"}
          </button>
        </div>
        
        <div className="mb-6">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
              <Person size={20} />
            </div>
            {sidebarOpen && (
              <div className="ml-2">
                <div className="font-medium">{user.name}</div>
                <div className="text-xs text-green-200">{user.role}</div>
              </div>
            )}
          </div>
        </div>
        
        <ul className="flex-1 space-y-2">
          <li>
            <Link href="/dashboard" className="flex items-center p-2 rounded hover:bg-green-700">
              <DashboardIcon size={20} />
              {sidebarOpen && <span className="ml-2">Dashboard</span>}
            </Link>
          </li>
          
          {user.role === "Customer" && (
            <>
              <li>
                <Link href="/dashboard/pickups/request" className="flex items-center p-2 rounded hover:bg-green-700">
                  <Truck size={20} />
                  {sidebarOpen && <span className="ml-2">Request Pickup</span>}
                </Link>
              </li>
              <li>
                <Link href="/dashboard/coupons" className="flex items-center p-2 rounded hover:bg-green-700">
                  <Discount size={20} />
                  {sidebarOpen && <span className="ml-2">My Rewards</span>}
                </Link>
              </li>
            </>
          )}
          
          {user.role === "Company" && (
            <>
              <li>
                <Link href="/dashboard/pickups/manage" className="flex items-center p-2 rounded hover:bg-green-700">
                  <LocalShipping size={20} />
                  {sidebarOpen && <span className="ml-2">Manage Pickups</span>}
                </Link>
              </li>
              <li>
                <Link href="/dashboard/payments" className="flex items-center p-2 rounded hover:bg-green-700">
                  <PaymentIcon size={20} />
                  {sidebarOpen && <span className="ml-2">Finances</span>}
                </Link>
              </li>
            </>
          )}
          
          {user.role === "Pickup Person" && (
            <li>
              <Link href="/dashboard/pickups" className="flex items-center p-2 rounded hover:bg-green-700">
                <LocalShipping size={20} />
                {sidebarOpen && <span className="ml-2">My Pickups</span>}
              </Link>
            </li>
          )}
          
          <li>
            <Link href="/dashboard/settings" className="flex items-center p-2 rounded hover:bg-green-700">
              <Settings size={20} />
              {sidebarOpen && <span className="ml-2">Settings</span>}
            </Link>
          </li>
        </ul>
        
        <button 
          onClick={() => {
            localStorage.removeItem("user");
            router.push("/login");
          }}
          className="flex items-center p-2 rounded hover:bg-green-700"
        >
          <LogOut size={20} />
          {sidebarOpen && <span className="ml-2">Logout</span>}
        </button>
      </nav>
      
      {/* Main Content */}
      <main className="flex-1 p-5 overflow-y-auto">
        {/* Header */}
        <header className="bg-white shadow-sm rounded-lg p-4 mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Welcome, {user.name}!</h1>
          <p className="text-gray-600">E-Waste Management Dashboard</p>
        </header>
        
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total E-Waste</p>
                <h3 className="text-2xl font-bold">{data.stats.totalCollected} kg</h3>
              </div>
              <div className="p-2 bg-green-100 rounded-lg">
                <Recycle size={20} className="text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Recycled</p>
                <h3 className="text-2xl font-bold">{data.stats.recycledPercentage}%</h3>
              </div>
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart size={20} className="text-blue-600" />
              </div>
            </div>
            <div className="mt-2 bg-gray-100 rounded-full h-2">
              <div 
                className="bg-blue-500 h-2 rounded-full" 
                style={{ width: `${data.stats.recycledPercentage}%` }}
              ></div>
            </div>
          </div>
          
          {user.role === "Company" && (
            <>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Revenue</p>
                    <h3 className="text-2xl font-bold">$5,280</h3>
                  </div>
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <PaymentIcon size={20} className="text-purple-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Pending Pickups</p>
                    <h3 className="text-2xl font-bold">
                      {data.pickups.filter(p => p.status === "scheduled").length}
                    </h3>
                  </div>
                  <div className="p-2 bg-amber-100 rounded-lg">
                    <Truck size={20} className="text-amber-600" />
                  </div>
                </div>
              </div>
            </>
          )}
          
          {user.role === "Customer" && (
            <>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">CO₂ Saved</p>
                    <h3 className="text-2xl font-bold">120 kg</h3>
                  </div>
                  <div className="p-2 bg-teal-100 rounded-lg">
                    <BarChart size={20} className="text-teal-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Reward Points</p>
                    <h3 className="text-2xl font-bold">320</h3>
                  </div>
                  <div className="p-2 bg-amber-100 rounded-lg">
                    <Discount size={20} className="text-amber-600" />
                  </div>
                </div>
              </div>
            </>
          )}
          
          {user.role === "Pickup Person" && (
            <>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Today's Pickups</p>
                    <h3 className="text-2xl font-bold">3</h3>
                  </div>
                  <div className="p-2 bg-amber-100 rounded-lg">
                    <LocalShipping size={20} className="text-amber-600" />
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Completion Rate</p>
                    <h3 className="text-2xl font-bold">94%</h3>
                  </div>
                  <div className="p-2 bg-green-100 rounded-lg">
                    <BarChart size={20} className="text-green-600" />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        
        {/* Main Dashboard Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Pickups Table */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-800">
                  {user.role === "Customer" ? "My Pickups" : 
                   user.role === "Company" ? "Recent Pickups" : "Assigned Pickups"}
                </h2>
                
                <div className="flex space-x-2">
                  <select 
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="p-1 border rounded text-sm"
                  >
                    <option value="all">All</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="p-1 border rounded text-sm"
                  />
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-2 text-sm font-medium text-gray-500">ID</th>
                      {user.role !== "Customer" && (
                        <th className="text-left py-2 px-2 text-sm font-medium text-gray-500">Customer</th>
                      )}
                      <th className="text-left py-2 px-2 text-sm font-medium text-gray-500">Address</th>
                      <th className="text-left py-2 px-2 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left py-2 px-2 text-sm font-medium text-gray-500">Status</th>
                      <th className="text-left py-2 px-2 text-sm font-medium text-gray-500">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredPickups().length > 0 ? (
                      getFilteredPickups().map((pickup) => (
                        <tr key={pickup.id} className="border-b hover:bg-gray-50">
                          <td className="py-2 px-2 text-sm">{pickup.id}</td>
                          {user.role !== "Customer" && (
                            <td className="py-2 px-2 text-sm">{pickup.customerName}</td>
                          )}
                          <td className="py-2 px-2 text-sm">{pickup.address}</td>
                          <td className="py-2 px-2 text-sm">{new Date(pickup.date).toLocaleDateString()}</td>
                          <td className="py-2 px-2 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(pickup.status)}`}>
                              {pickup.status.charAt(0).toUpperCase() + pickup.status.slice(1)}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-sm">
                            <Link href={`/dashboard/pickups/${pickup.id}`} className="text-blue-600 hover:text-blue-800">
                              View
                            </Link>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={user.role !== "Customer" ? 6 : 5} className="py-4 text-center text-gray-500">
                          No pickups found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          
          {/* Right Column - Quick Actions */}
          <div>
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h2>
              
              {user.role === "Customer" && (
                <div className="space-y-2">
                  <Link href="/dashboard/pickups/request" className="block w-full py-2 px-3 bg-green-600 hover:bg-green-700 text-white rounded text-center font-medium">
                    Request New Pickup
                  </Link>
                  <Link href="/dashboard/rewards/redeem" className="block w-full py-2 px-3 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded text-center font-medium">
                    Redeem Rewards
                  </Link>
                  <Link href="/e-waste-guide" className="block w-full py-2 px-3 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded text-center font-medium">
                    Recycling Guide
                  </Link>
                </div>
              )}
              
              {user.role === "Company" && (
                <div className="space-y-2">
                  <Link href="/dashboard/pickups/schedule" className="block w-full py-2 px-3 bg-green-600 hover:bg-green-700 text-white rounded text-center font-medium">
                    Schedule Pickups
                  </Link>
                  <Link href="/dashboard/reports" className="block w-full py-2 px-3 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded text-center font-medium">
                    Generate Reports
                  </Link>
                  <Link href="/dashboard/customers" className="block w-full py-2 px-3 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded text-center font-medium">
                    Manage Customers
                  </Link>
                </div>
              )}
              
              {user.role === "Pickup Person" && (
                <div className="space-y-2">
                  <Link href="/dashboard/pickups/start" className="block w-full py-2 px-3 bg-green-600 hover:bg-green-700 text-white rounded text-center font-medium">
                    Start Pickup
                  </Link>
                  <Link href="/dashboard/route" className="block w-full py-2 px-3 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded text-center font-medium">
                    View Route
                  </Link>
                  <Link href="/dashboard/issues" className="block w-full py-2 px-3 bg-red-100 hover:bg-red-200 text-red-800 rounded text-center font-medium">
                    Report Issue
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;