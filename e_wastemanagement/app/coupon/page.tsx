"use client";

import React, { useState } from 'react';
import { 
  useGetCouponsQuery, 
  useCreateCouponMutation, 
  useUpdateCouponMutation, 
  useDeleteCouponMutation,
  Coupon 
} from '@/lib/couponApi';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Trash2, Edit, PlusCircle } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const CouponManagementPage: React.FC = () => {
  const { data: coupons, isLoading, error } = useGetCouponsQuery();
  const [createCoupon] = useCreateCouponMutation();
  const [updateCoupon] = useUpdateCouponMutation();
  const [deleteCoupon] = useDeleteCouponMutation();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentCoupon, setCurrentCoupon] = useState<Partial<Coupon>>({
    code: '',
    discountType: 'percentage',
    discountValue: 0,
    expirationDate: new Date(),
    status: 'active',
    createdBy: 'admin', // Replace with actual user ID
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentCoupon._id) {
        await updateCoupon({ 
          id: currentCoupon._id, 
          updatedCoupon: currentCoupon 
        }).unwrap();
        toast.success('Coupon updated successfully');
      } else {
        await createCoupon(currentCoupon).unwrap();
        toast.success('Coupon created successfully');
      }
      setIsDialogOpen(false);
    } catch (err) {
      toast.error('Failed to save coupon');
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCoupon(id).unwrap();
      toast.success('Coupon deleted successfully');
    } catch (err) {
      toast.error('Failed to delete coupon');
      console.error(err);
    }
  };

  const openEditDialog = (coupon: Coupon) => {
    setCurrentCoupon(coupon);
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setCurrentCoupon({
      code: '',
      discountType: 'percentage',
      discountValue: 0,
      expirationDate: new Date(),
      status: 'active',
      createdBy: 'admin',
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Coupon Management</CardTitle>
          <Button 
            onClick={openCreateDialog} 
            variant="outline" 
            className="flex items-center gap-2"
          >
            <PlusCircle className="w-5 h-5" /> Create Coupon
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>Loading coupons...</p>
          ) : error ? (
            <p>Error loading coupons</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Discount Type</TableHead>
                  <TableHead>Discount Value</TableHead>
                  <TableHead>Expiration Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons?.map((coupon) => (
                  <TableRow key={coupon._id}>
                    <TableCell>{coupon.code}</TableCell>
                    <TableCell>{coupon.discountType}</TableCell>
                    <TableCell>
                      {coupon.discountValue}
                      {coupon.discountType === 'percentage' ? '%' : '$'}
                    </TableCell>
                    <TableCell>
                      {format(new Date(coupon.expirationDate), 'PP')}
                    </TableCell>
                    <TableCell>
                      <span 
                        className={`px-2 py-1 rounded text-xs ${
                          coupon.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {coupon.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          onClick={() => openEditDialog(coupon)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          onClick={() => handleDelete(coupon._id!)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {currentCoupon._id ? 'Edit Coupon' : 'Create Coupon'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Coupon Code</Label>
              <Input 
                value={currentCoupon.code} 
                onChange={(e) => setCurrentCoupon(prev => ({ 
                  ...prev, 
                  code: e.target.value 
                }))}
                required 
                placeholder="Enter coupon code" 
              />
            </div>
            <div>
              <Label>Discount Type</Label>
              <Select 
                value={currentCoupon.discountType}
                onValueChange={(value) => setCurrentCoupon(prev => ({ 
                  ...prev, 
                  discountType: value as 'percentage' | 'fixed' 
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select discount type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="fixed">Fixed Amount</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Discount Value</Label>
              <Input 
                type="number" 
                value={currentCoupon.discountValue} 
                onChange={(e) => setCurrentCoupon(prev => ({ 
                  ...prev, 
                  discountValue: Number(e.target.value) 
                }))}
                required 
                placeholder="Enter discount value" 
              />
            </div>
            <div>
              <Label>Expiration Date</Label>
              <Input 
                type="date" 
                value={currentCoupon.expirationDate 
                  ? new Date(currentCoupon.expirationDate).toISOString().split('T')[0] 
                  : ''
                } 
                onChange={(e) => setCurrentCoupon(prev => ({ 
                  ...prev, 
                  expirationDate: new Date(e.target.value) 
                }))}
                required 
              />
            </div>
            <div>
              <Label>Status</Label>
              <Select 
                value={currentCoupon.status}
                onValueChange={(value) => setCurrentCoupon(prev => ({ 
                  ...prev, 
                  status: value as 'active' | 'disabled' 
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="disabled">Disabled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full">
              {currentCoupon._id ? 'Update Coupon' : 'Create Coupon'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CouponManagementPage;