import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AILoadingOrb, { AILoadingInline } from '@/components/ui/ai-loading-orb';
import AILoadingOrbWebGL from '@/components/ui/ai-loading-orb-webgl';
import AILoadingModal, { useAILoading } from '@/components/ui/ai-loading-modal';
import { Brain, Wand2, Sparkles, Zap } from 'lucide-react';

export default function AILoadingDemo() {
  const [hue, setHue] = useState(280);
  const [size, setSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('lg');
  const [intensity, setIntensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [useWebGL, setUseWebGL] = useState(true);
  
  const { 
    isLoading, 
    progress, 
    message, 
    startLoading, 
    updateProgress, 
    stopLoading 
  } = useAILoading();

  const simulateAIProcess = async () => {
    startLoading('Initializing AI processing...');
    
    // Simulate different stages of AI processing
    const stages = [
      { progress: 10, message: 'Analyzing your request...' },
      { progress: 25, message: 'Processing document content...' },
      { progress: 45, message: 'Running AI analysis...' },
      { progress: 65, message: 'Generating insights...' },
      { progress: 80, message: 'Formatting results...' },
      { progress: 95, message: 'Finalizing output...' },
      { progress: 100, message: 'Complete!' }
    ];

    for (const stage of stages) {
      await new Promise(resolve => setTimeout(resolve, 800));
      updateProgress(stage.progress, stage.message);
    }

    setTimeout(stopLoading, 1000);
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-cyan-600 bg-clip-text text-transparent">
          AI Loading Animations
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Beautiful, organic loading animations for AI processing states. Inspired by shader-based orb animations 
          but built with pure CSS for performance and compatibility.
        </p>
      </div>

      {/* Interactive Demo */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wand2 className="w-5 h-5" />
            Interactive Demo
          </CardTitle>
          <CardDescription>
            Customize the loading animation and see how it looks in different contexts.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Hue ({hue}°)</label>
              <Slider
                value={[hue]}
                onValueChange={(value) => setHue(value[0])}
                max={360}
                step={10}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Size</label>
              <Select value={size} onValueChange={setSize}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sm">Small</SelectItem>
                  <SelectItem value="md">Medium</SelectItem>
                  <SelectItem value="lg">Large</SelectItem>
                  <SelectItem value="xl">Extra Large</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Intensity</label>
              <Select value={intensity} onValueChange={setIntensity}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Version</label>
              <Select value={useWebGL ? "webgl" : "css"} onValueChange={(value) => setUseWebGL(value === "webgl")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="webgl">WebGL Shader</SelectItem>
                  <SelectItem value="css">CSS Animation</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Preview */}
          {/* Preview */}
          <div className="flex justify-center p-8 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-lg border">
            {useWebGL ? (
              <AILoadingOrbWebGL 
                size={size}
                hue={hue}
                hoverIntensity={intensity === 'low' ? 0.05 : intensity === 'high' ? 0.18 : 0.11}
                message="AI is processing your request..."
                forceHoverState={true}
                rotateOnHover={true}
              />
            ) : (
              <AILoadingOrb 
                size={size}
                hue={hue}
                intensity={intensity}
                message="AI is processing your request..."
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Usage Examples */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5" />
              Modal Example
            </CardTitle>
            <CardDescription>
              Full-screen modal for intensive AI operations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={simulateAIProcess} 
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? 'Processing...' : 'Start AI Analysis'}
            </Button>
            
            <p className="text-sm text-muted-foreground">
              This will show a modal with progress tracking through different AI processing stages.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Inline Examples
            </CardTitle>
            <CardDescription>
              Compact versions for buttons and status indicators
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Button variant="outline" className="w-full" disabled>
                <AILoadingInline size="sm" className="mr-2" />
                Generating Match
              </Button>
              
              <Button variant="outline" className="w-full" disabled>
                <AILoadingInline size="sm" className="mr-2" />
                Processing Brief
              </Button>
              
              <div className="p-3 border rounded-lg">
                <AILoadingInline size="md" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Color Variations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Color Variations
          </CardTitle>
          <CardDescription>
            Different hue settings for various AI operations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { name: 'Default', hue: 280, desc: 'General AI processing' },
              { name: 'Success', hue: 120, desc: 'Completion states' },
              { name: 'Warning', hue: 45, desc: 'Validation checks' },
              { name: 'Energy', hue: 190, desc: 'High performance' }
            ].map((variant) => (
              <div key={variant.name} className="text-center space-y-2">
                <AILoadingOrb 
                  size="md" 
                  hue={variant.hue} 
                  message=""
                  className="p-4"
                />
                <div>
                  <h4 className="font-medium">{variant.name}</h4>
                  <p className="text-xs text-muted-foreground">{variant.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Loading Modal */}
      <AILoadingModal
        isOpen={isLoading}
        title="AI Analysis in Progress"
        message={message}
        progress={progress}
        hue={hue}
        size="xl"
      />
    </div>
  );
}