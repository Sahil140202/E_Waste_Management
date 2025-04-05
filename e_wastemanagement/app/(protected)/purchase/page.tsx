"use client";

import { useEffect, useState } from "react";
import { useGetUserPurchasesQuery, useDownloadInvoiceQuery, useGetPurchaseDetailsQuery } from "@/app/_api_query/purchaseApi";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Filter,
  Calendar,
  Package,
  Tag,
  ArrowUpDown,
  ShoppingBag,
  Download,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Purchase as APIPurchase } from "@/app/_api_query/purchaseApi";
import { Model } from "mongoose";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";

// Update the interface to match the API
interface EWasteItem {
  _id: string;
  name: string;
  price: number;
  deviceType?: string;
  brand?: string;
  model?: string;
  condition?: string;
  weight?: number;
  images?: string[];
}

// Extended purchase type for our component
interface PurchaseItem extends Omit<APIPurchase, 'itemId'> {
  itemId: string | EWasteItem | Model<any, {}, {}, {}, any, any>;
  // Additional fields from transform response
  deviceType?: string;
  brand?: string;
  model?: string;
  condition?: string;
  estimatedPrice?: number;
  weight?: number;
  images?: string[];
}

const getStatusColor = (status: string) => {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "DELIVERED":
      return "bg-green-100 text-green-800 border-green-200";
    case "PENDING":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "FAILED":
    case "CANCELLED":
    case "REFUNDED":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const formatDate = (dateString: string) => {
  const options: Intl.DateTimeFormatOptions = { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

const PurchaseHistoryPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<string | null>(null);
  const [selectedPurchaseForDetails, setSelectedPurchaseForDetails] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const { data, isLoading, isFetching, refetch } = useGetUserPurchasesQuery(
    {
      search: searchTerm || undefined,
      page: currentPage,
      limit: 6, // Reduced for better visuals
      status: statusFilter !== "All" ? statusFilter : undefined,
      sortOrder,
    },
    {
      skip: false,
      refetchOnMountOrArgChange: true,
    }
  );

  // Get purchase details when a specific purchase is selected
  const { data: purchaseDetails, isLoading: isLoadingDetails } = useGetPurchaseDetailsQuery(
    selectedPurchaseForDetails || '',
    { skip: !selectedPurchaseForDetails || !isDetailsOpen }
  );

  const purchases = Array.isArray(data?.items) ? data.items as PurchaseItem[] : [];
  const totalPages = data?.totalPages || 1;

  // Prepare download invoice when a purchase is selected
  const { data: invoiceData, isLoading: isDownloading } = useDownloadInvoiceQuery(
    selectedPurchase || '',
    { skip: !selectedPurchase }
  );

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value: string) => {
    setSortOrder(value);
    setCurrentPage(1);
  };

  const toggleFilters = () => {
    setIsFiltersOpen(!isFiltersOpen);
  };

  const downloadInvoice = (purchaseId: string) => {
    setSelectedPurchase(purchaseId);
  };

  const viewPurchaseDetails = (purchaseId: string) => {
    setSelectedPurchaseForDetails(purchaseId);
    setIsDetailsOpen(true);
  };

  // Effect to handle invoice download
  useEffect(() => {
    if (invoiceData && selectedPurchase) {
      const url = URL.createObjectURL(invoiceData);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${selectedPurchase}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSelectedPurchase(null);
    }
  }, [invoiceData, selectedPurchase]);

  useEffect(() => {
    refetch();
  }, [searchTerm, currentPage, statusFilter, sortOrder, refetch]);

  // Helper function to safely get item name
  const getItemName = (purchase: PurchaseItem): string => {
    // Case 1: itemId is an object with name property (EWasteItem)
    if (typeof purchase.itemId === 'object' && purchase.itemId !== null) {
      if ('name' in purchase.itemId) {
        return purchase.itemId.name;
      }
    }
    
    // Case 2: Use transformed properties from API
    if (purchase.deviceType) {
      return purchase.deviceType;
    }
    
    // Case 3: Use brand/model if available
    if (purchase.brand) {
      return purchase.model ? `${purchase.brand} ${purchase.model}` : purchase.brand;
    }
    
    // Case 4: Fallback
    return 'Unknown Item';
  };

  // Helper function to safely get item price
  const getItemPrice = (purchase: PurchaseItem): number => {
    // Case 1: itemId is an object with price property (EWasteItem)
    if (typeof purchase.itemId === 'object' && purchase.itemId !== null) {
      if ('price' in purchase.itemId) {
        return purchase.itemId.price;
      }
    }
    
    // Case 2: Use estimatedPrice if available (from transform)
    if (purchase.estimatedPrice !== undefined) {
      return purchase.estimatedPrice;
    }
    
    // Case 3: Calculate from totalPrice and quantity
    return purchase.totalPrice / purchase.quantity;
  };

  // Function to open Google Maps link
  const openGoogleMaps = (link: string) => {
    window.open(link, '_blank');
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto bg-gradient-to-br from-white to-indigo-50 rounded-xl shadow-lg">
      <div className="flex items-center justify-between border-b border-indigo-100 pb-4">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-lg shadow-md">
            <ShoppingBag className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Purchase History
            </h1>
            <p className="text-gray-500 text-sm">Track your orders and deliveries</p>
          </div>
        </div>
        <Button
          variant="outline"
          className="flex items-center gap-2 transition-all hover:bg-indigo-100 border-indigo-200"
          onClick={toggleFilters}
        >
          <Filter className="h-4 w-4" />
          {isFiltersOpen ? "Hide Filters" : "Show Filters"}
        </Button>
      </div>

      <div
        className={`space-y-4 transition-all duration-300 ${
          isFiltersOpen
            ? "max-h-96 opacity-100"
            : "max-h-0 opacity-0 overflow-hidden"
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="search" className="flex items-center gap-2 text-indigo-700">
              <Search className="h-4 w-4" />
              Search Items
            </Label>
            <div className="relative">
              <Input
                id="search"
                placeholder="Search by item name..."
                value={searchTerm}
                onChange={handleSearch}
                className="pl-10 border-indigo-200 focus:border-indigo-500 focus:ring-indigo-500 transition-all"
              />
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status" className="flex items-center gap-2 text-indigo-700">
              <Tag className="h-4 w-4" />
              Status
            </Label>
            <Select onValueChange={handleStatusChange} defaultValue="All">
              <SelectTrigger className="border-indigo-200">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
                <SelectItem value="REFUNDED">Refunded</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sort" className="flex items-center gap-2 text-indigo-700">
              <ArrowUpDown className="h-4 w-4" />
              Sort By
            </Label>
            <Select onValueChange={handleSortChange} defaultValue="newest">
              <SelectTrigger className="border-indigo-200">
                <SelectValue placeholder="Sort order" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="priceHigh">Price: High to Low</SelectItem>
                <SelectItem value="priceLow">Price: Low to High</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isLoading || isFetching ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="overflow-hidden border-indigo-100">
              <div className="h-2 bg-gradient-to-r from-indigo-400 to-purple-500"></div>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-2/3 mb-4" />
                <Skeleton className="h-4 w-1/2 mb-2" />
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/3 mb-4" />
                <div className="flex justify-between items-center mt-4">
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : purchases.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-indigo-200 rounded-lg bg-white">
          <Package className="h-16 w-16 text-indigo-300 mx-auto mb-4" />
          <h3 className="text-2xl font-medium text-indigo-700">No purchases found</h3>
          <p className="text-gray-500 mt-2 max-w-md mx-auto">
            We couldn't find any purchases matching your criteria. Try adjusting your search or filters.
          </p>
          <Button 
            variant="outline" 
            className="mt-6 border-indigo-200 text-indigo-600 hover:bg-indigo-50"
            onClick={() => {
              setSearchTerm("");
              setStatusFilter("All");
              setSortOrder("newest");
            }}
          >
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {purchases.map((purchase) => {
            const itemName = getItemName(purchase);
            const itemPrice = getItemPrice(purchase);

            return (
              <Card key={purchase._id} className="overflow-hidden border-indigo-100 transition-all hover:shadow-md hover:translate-y-px">
                <div className={`h-2 ${getStatusColor(purchase.status).replace("bg-", "bg-").replace("text-", "")}`}></div>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <h2 className="text-lg font-semibold text-gray-900 line-clamp-1">{itemName}</h2>
                    <Badge className={`${getStatusColor(purchase.status)} px-3 py-1 font-medium capitalize border`}>
                      {purchase.status.toLowerCase()}
                    </Badge>
                  </div>
                  
                  <div className="mt-4 text-sm text-gray-700 space-y-2">
                    {purchase.brand && purchase.model && (
                      <p className="text-gray-600">
                        {purchase.brand} {purchase.model}
                      </p>
                    )}
                    <div className="flex justify-between">
                      <span>Price:</span>
                      <span className="font-medium">${itemPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Quantity:</span>
                      <span className="font-medium">{purchase.quantity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total:</span>
                      <span className="font-semibold text-indigo-700">${purchase.totalPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-500 pt-2">
                      <Calendar className="w-3 h-3" />
                      {formatDate(purchase.createdAt)}
                    </div>
                  </div>
                  
                  <div className="mt-6 flex justify-between items-center pt-4 border-t border-gray-100">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-indigo-200 text-indigo-600 hover:bg-indigo-50 flex items-center gap-1"
                      onClick={() => downloadInvoice(purchase._id)}
                      disabled={isDownloading && selectedPurchase === purchase._id}
                    >
                      <Download className="w-3 h-3" />
                      {isDownloading && selectedPurchase === purchase._id ? "Processing..." : "Invoice"}
                    </Button>
                    
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-gray-500 hover:text-indigo-600"
                      onClick={() => viewPurchaseDetails(purchase._id)}
                    >
                      Details <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!isLoading && !isFetching && purchases.length > 0 && (
        <Pagination className="mt-10">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => handlePageChange(currentPage - 1)}
                className={`${
                  currentPage === 1 ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-indigo-50"
                }`}
                disabled={currentPage === 1}
              />
            </PaginationItem>

            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let pageNumber;
              if (totalPages <= 5) {
                pageNumber = i + 1;
              } else if (currentPage <= 3) {
                pageNumber = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNumber = totalPages - 4 + i;
              } else {
                pageNumber = currentPage - 2 + i;
              }

              return (
                <PaginationItem key={i}>
                  <Button
                    variant={currentPage === pageNumber ? "default" : "outline"}
                    size="icon"
                    onClick={() => handlePageChange(pageNumber)}
                    className={currentPage === pageNumber ? "bg-indigo-600 hover:bg-indigo-700" : "border-indigo-200 hover:bg-indigo-50"}
                  >
                    {pageNumber}
                  </Button>
                </PaginationItem>
              );
            })}

            <PaginationItem>
              <PaginationNext
                onClick={() => handlePageChange(currentPage + 1)}
                className={`${
                  currentPage === totalPages ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-indigo-50"
                }`}
                disabled={currentPage === totalPages}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
      
      {/* Order Summary */}
      {!isLoading && !isFetching && purchases.length > 0 && (
        <div className="mt-8 p-6 bg-white rounded-lg border border-indigo-100 shadow-sm">
          <h3 className="text-lg font-semibold text-indigo-700 mb-4">Order Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div className="p-4 bg-indigo-50 rounded-lg">
              <p className="text-gray-600 text-sm">Total Orders</p>
              <p className="text-2xl font-bold text-indigo-700">{data?.totalCount || 0}</p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-gray-600 text-sm">Completed Orders</p>
              <p className="text-2xl font-bold text-green-700">
                {purchases.filter(p => p.status.toUpperCase() === "COMPLETED").length}
              </p>
            </div>
            <div className="p-4 bg-yellow-50 rounded-lg">
              <p className="text-gray-600 text-sm">Pending Orders</p>
              <p className="text-2xl font-bold text-yellow-700">
                {purchases.filter(p => p.status.toUpperCase() === "PENDING").length}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Purchase Details Dialog */}
      <Dialog 
        open={isDetailsOpen} 
        onOpenChange={(open) => {
          setIsDetailsOpen(open);
          if (!open) setSelectedPurchaseForDetails(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delivery Details</DialogTitle>
            <DialogDescription>
              View the delivery information for this purchase.
            </DialogDescription>
          </DialogHeader>

          {isLoadingDetails ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : purchaseDetails ? (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <h4 className="font-medium text-gray-700">Delivery Address</h4>
                <p className="text-gray-600 p-3 bg-gray-50 rounded-md border border-gray-100">
                  {purchaseDetails.deliveryAddress}
                </p>
              </div>

              {purchaseDetails.googleMapsLink && (
                <Button
                  onClick={() => openGoogleMaps(purchaseDetails.googleMapsLink)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <MapPin className="mr-2 h-4 w-4" /> View on Google Maps
                </Button>
              )}
            </div>
          ) : (
            <div className="py-6 text-center text-gray-500">
              No delivery details available.
            </div>
          )}
          
          <DialogClose asChild>
            <Button variant="outline" className="w-full">Close</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PurchaseHistoryPage;