import React from 'react';
import { Link } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, ArrowRight, FileText, User, Settings } from 'lucide-react';

export function CreatorAgreementComplete() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8">
        {/* Success Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Agreement Signed Successfully!</h1>
          <p className="text-lg text-gray-600">
            Welcome to Distinkt.co! Your creator agreement has been completed and you're now ready to start working with brands.
          </p>
        </div>

        {/* Status Card */}
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-800">
              <FileText className="w-5 h-5" />
              Creator Agreement Status
            </CardTitle>
            <CardDescription className="text-green-700">
              Your legal agreement with Distinkt.co has been successfully executed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-green-800">Agreement Status</span>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                ✓ Completed
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-green-800">Profile Status</span>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                Active
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-green-800">Ready for Projects</span>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                ✓ Yes
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card>
          <CardHeader>
            <CardTitle>Next Steps</CardTitle>
            <CardDescription>
              Complete your profile to start receiving brand collaboration opportunities
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4">
              <Link href="/creator/dashboard">
                <Button className="w-full justify-between" size="lg">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Go to Creator Dashboard
                  </div>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              
              <Link href="/creator/profile/edit">
                <Button variant="outline" className="w-full justify-between" size="lg">
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    Complete Your Profile
                  </div>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Support Information */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <h3 className="font-semibold text-blue-900">Need Help?</h3>
              <p className="text-sm text-blue-700">
                If you have any questions about your agreement or getting started, 
                contact our support team at <strong>support@distinkt.co</strong>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}