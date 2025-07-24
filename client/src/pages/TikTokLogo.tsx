import { Download, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

export default function TikTokLogo() {
  const [copiedSvg, setCopiedSvg] = useState(false);

  const handleCopySvg = async () => {
    try {
      const response = await fetch('/logo-square-tiktok.svg');
      const svgContent = await response.text();
      await navigator.clipboard.writeText(svgContent);
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 2000);
    } catch (error) {
      console.error('Failed to copy SVG:', error);
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = '/logo-square-tiktok.svg';
    link.download = 'distinkt-logo-square-tiktok.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Distinkt.co TikTok Logo</h1>
          <p className="text-slate-600 text-lg">Square format optimized for TikTok social media platform</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Logo Preview */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Square Logo Preview
                <Badge variant="secondary">400x400px</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Large Preview */}
              <div className="flex justify-center p-8 bg-white rounded-lg border-2 border-dashed border-slate-200">
                <img 
                  src="/logo-square-tiktok.svg" 
                  alt="Distinkt.co Square Logo" 
                  className="w-64 h-64"
                />
              </div>

              {/* TikTok Context Preview */}
              <div className="bg-black rounded-lg p-4">
                <div className="text-white text-sm font-medium mb-2">TikTok Profile Preview</div>
                <div className="flex items-center gap-3">
                  <img 
                    src="/logo-square-tiktok.svg" 
                    alt="Profile" 
                    className="w-12 h-12 rounded-full"
                  />
                  <div>
                    <div className="text-white font-semibold">@distinkt.co</div>
                    <div className="text-gray-400 text-sm">Creative Talent Matching</div>
                  </div>
                </div>
              </div>

              {/* Size Variations */}
              <div className="grid grid-cols-4 gap-4 p-4 bg-slate-50 rounded-lg">
                <div className="text-center">
                  <img src="/logo-square-tiktok.svg" alt="32px" className="w-8 h-8 mx-auto mb-1"/>
                  <div className="text-xs text-slate-600">32px</div>
                </div>
                <div className="text-center">
                  <img src="/logo-square-tiktok.svg" alt="48px" className="w-12 h-12 mx-auto mb-1"/>
                  <div className="text-xs text-slate-600">48px</div>
                </div>
                <div className="text-center">
                  <img src="/logo-square-tiktok.svg" alt="64px" className="w-16 h-16 mx-auto mb-1"/>
                  <div className="text-xs text-slate-600">64px</div>
                </div>
                <div className="text-center">
                  <img src="/logo-square-tiktok.svg" alt="96px" className="w-24 h-24 mx-auto mb-1"/>
                  <div className="text-xs text-slate-600">96px</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Logo Details & Actions */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Logo Specifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Specifications */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-slate-600">Format:</span>
                  <span className="font-medium">SVG (Vector)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Dimensions:</span>
                  <span className="font-medium">400x400px</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Aspect Ratio:</span>
                  <span className="font-medium">1:1 (Square)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Primary Color:</span>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-[#6A8D8D] border"></div>
                    <span className="font-medium">#6A8D8D</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Background:</span>
                  <span className="font-medium">Circular with depth</span>
                </div>
              </div>

              {/* Features */}
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-900">Design Features:</h4>
                <ul className="space-y-1 text-sm text-slate-600">
                  <li>• Distinctive "D" lettermark</li>
                  <li>• Creative camera/film elements</li>
                  <li>• Network connection motifs</li>
                  <li>• Brand name integration</li>
                  <li>• Optimized for mobile viewing</li>
                  <li>• High contrast for visibility</li>
                </ul>
              </div>

              {/* Download Actions */}
              <div className="space-y-3 pt-4 border-t">
                <Button 
                  onClick={handleDownload}
                  className="w-full bg-[#6A8D8D] hover:bg-[#5A7D7D]"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download SVG
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={handleCopySvg}
                  className="w-full"
                >
                  {copiedSvg ? (
                    <>
                      <Check className="w-4 h-4 mr-2 text-green-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy SVG Code
                    </>
                  )}
                </Button>
              </div>

              {/* TikTok Tips */}
              <div className="bg-slate-50 p-4 rounded-lg">
                <h4 className="font-semibold text-slate-900 mb-2">TikTok Usage Tips:</h4>
                <ul className="space-y-1 text-sm text-slate-600">
                  <li>• Use as profile picture at 200x200px minimum</li>
                  <li>• Works well on both light and dark backgrounds</li>
                  <li>• Maintains clarity when scaled to small sizes</li>
                  <li>• Vector format ensures crisp display on all devices</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Back to App */}
        <div className="text-center mt-8">
          <Button variant="outline" onClick={() => window.history.back()}>
            Back to App
          </Button>
        </div>
      </div>
    </div>
  );
}