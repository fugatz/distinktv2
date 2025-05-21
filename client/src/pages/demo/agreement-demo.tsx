import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface SigningURLResponse {
  documentId: string;
  embeddedSigningUrl: string;
  success: boolean;
}

export default function AgreementDemo() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [signingUrl, setSigningUrl] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleClientSignature = async () => {
    if (!name || !email) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiRequest('POST', '/api/signature/client', { name, email });
      const data: SigningURLResponse = await res.json();
      
      if (data.success) {
        setSigningUrl(data.embeddedSigningUrl);
        setDocumentId(data.documentId);
        toast({
          title: 'Success',
          description: 'Signing URL generated successfully',
        });
      } else {
        toast({
          title: 'Error',
          description: 'Failed to generate signing URL',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while generating the signing URL',
        variant: 'destructive'
      });
      console.error('Error generating signing URL:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectorSignature = async () => {
    if (!name || !email) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiRequest('POST', '/api/signature/director', { name, email });
      const data: SigningURLResponse = await res.json();
      
      if (data.success) {
        setSigningUrl(data.embeddedSigningUrl);
        setDocumentId(data.documentId);
        toast({
          title: 'Success',
          description: 'Signing URL generated successfully',
        });
      } else {
        toast({
          title: 'Error',
          description: 'Failed to generate signing URL',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while generating the signing URL',
        variant: 'destructive'
      });
      console.error('Error generating signing URL:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkStatus = async () => {
    if (!documentId) {
      toast({
        title: 'No document ID',
        description: 'Please generate a signing URL first',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiRequest('POST', '/api/signature/status', { documentId });
      const data = await res.json();
      
      toast({
        title: 'Document Status',
        description: `Status: ${data.status}`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while checking document status',
        variant: 'destructive'
      });
      console.error('Error checking document status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-bold mb-6">E-Signature Demo</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <Tabs defaultValue="client">
            <TabsList className="mb-4">
              <TabsTrigger value="client">Client Agreement</TabsTrigger>
              <TabsTrigger value="director">Director Agreement</TabsTrigger>
            </TabsList>
            
            <TabsContent value="client">
              <Card>
                <CardHeader>
                  <CardTitle>Client Agreement Signing</CardTitle>
                  <CardDescription>
                    Generate a signing URL for the client agreement
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input 
                      id="name" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter full name" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter email" 
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button disabled={isLoading} onClick={handleClientSignature}>
                    {isLoading ? 'Loading...' : 'Generate Signing URL'}
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
            
            <TabsContent value="director">
              <Card>
                <CardHeader>
                  <CardTitle>Director Agreement Signing</CardTitle>
                  <CardDescription>
                    Generate a signing URL for the director agreement
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="director-name">Name</Label>
                    <Input 
                      id="director-name" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter full name" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="director-email">Email</Label>
                    <Input 
                      id="director-email" 
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter email" 
                    />
                  </div>
                </CardContent>
                <CardFooter>
                  <Button disabled={isLoading} onClick={handleDirectorSignature}>
                    {isLoading ? 'Loading...' : 'Generate Signing URL'}
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
          
          {documentId && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Document Status</CardTitle>
                <CardDescription>
                  Check the status of the current document
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm font-medium">Document ID: {documentId}</p>
              </CardContent>
              <CardFooter>
                <Button disabled={isLoading} onClick={checkStatus}>
                  {isLoading ? 'Loading...' : 'Check Status'}
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>
        
        <div>
          {signingUrl ? (
            <div className="border rounded-lg p-4 h-full">
              <h2 className="text-xl font-semibold mb-4">Embedded Signing Preview</h2>
              <div className="h-[600px] overflow-auto">
                <p className="mb-4 p-4 bg-gray-100 rounded">
                  In a real implementation, this would embed an iframe with the signing URL:
                  <code className="block mt-2 p-2 bg-gray-200 rounded text-xs break-all">
                    {signingUrl}
                  </code>
                </p>
                <div className="flex items-center justify-center h-[400px] border-2 border-dashed border-gray-300 rounded-lg">
                  <div className="text-center">
                    <p className="text-gray-500 mb-2">Document Signing Interface</p>
                    <p className="text-sm text-gray-400">
                      This is where the document signing interface would be displayed
                    </p>
                    <Button 
                      variant="outline" 
                      className="mt-4"
                      onClick={() => window.open(signingUrl, '_blank')}
                    >
                      Open Signing URL in New Tab
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full border rounded-lg">
              <div className="text-center p-6">
                <h2 className="text-xl font-semibold mb-2">No Signing URL Generated</h2>
                <p className="text-gray-500">
                  Fill out the form and generate a signing URL to see the preview
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}