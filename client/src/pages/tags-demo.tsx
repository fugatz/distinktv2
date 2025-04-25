import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TagSelector, TagList } from "@/components/tags";
import { useTags, type Tag } from "@/hooks/use-tags";

export function TagsDemo() {
  const [selectedTab, setSelectedTab] = useState("director");
  const [directorTags, setDirectorTags] = useState<Tag[]>([]);
  const [projectTags, setProjectTags] = useState<Tag[]>([]);
  
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Tags System Demo</h1>
      
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tag Management</CardTitle>
            <CardDescription>
              Add, remove, and manage tags for directors and projects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedTab} onValueChange={setSelectedTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="director">Director Tags</TabsTrigger>
                <TabsTrigger value="project">Project Tags</TabsTrigger>
              </TabsList>
              
              <TabsContent value="director">
                <TagSelector
                  entityId={1} // Demo director ID
                  entityType="director"
                  selectedTags={directorTags}
                  onTagsChange={setDirectorTags}
                  canAddCuratorTags={false}
                  allowCustomTags={true}
                  categories={["style", "industry", "expertise", "location", "Years of Experience", "Awards", "UNION"]}
                />
              </TabsContent>
              
              <TabsContent value="project">
                <TagSelector
                  entityId={1} // Demo project ID
                  entityType="project"
                  selectedTags={projectTags}
                  onTagsChange={setProjectTags}
                  canAddCuratorTags={false}
                  allowCustomTags={true}
                  categories={["style", "industry", "deliverable", "budget", "Years of Experience", "Awards", "UNION"]}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Tag Display Examples</CardTitle>
            <CardDescription>
              Different ways to display tags in the application
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            <div>
              <h3 className="text-lg font-medium mb-2">Director Profile Summary</h3>
              <Card className="p-4">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-gray-200"></div>
                  <div>
                    <h4 className="text-lg font-medium">John Director</h4>
                    <p className="text-sm text-gray-500">Los Angeles, CA</p>
                  </div>
                </div>
                
                <h5 className="font-medium text-sm mb-1">Style</h5>
                <TagList 
                  tags={directorTags} 
                  category="style" 
                  size="sm" 
                  showType={true}
                  maxTags={3}
                />
                
                <h5 className="font-medium text-sm mt-3 mb-1">Industry Experience</h5>
                <TagList 
                  tags={directorTags} 
                  category="industry" 
                  size="sm"
                  showType={true}
                />
                
                <h5 className="font-medium text-sm mt-3 mb-1">Awards</h5>
                <TagList 
                  tags={directorTags} 
                  category="Awards" 
                  size="sm"
                  showType={true}
                />
                
                <h5 className="font-medium text-sm mt-3 mb-1">Years of Experience</h5>
                <TagList 
                  tags={directorTags} 
                  category="Years of Experience" 
                  size="sm"
                  showType={true}
                />
                
                <h5 className="font-medium text-sm mt-3 mb-1">UNION Status</h5>
                <TagList 
                  tags={directorTags} 
                  category="UNION" 
                  size="sm"
                  showType={true}
                />
              </Card>
            </div>
            
            <div>
              <h3 className="text-lg font-medium mb-2">Project Card Example</h3>
              <Card className="p-4">
                <h4 className="text-lg font-medium mb-1">Brand Campaign Project</h4>
                <p className="text-sm text-gray-500 mb-3">$50,000 - $75,000 • Due in 3 weeks</p>
                
                <div className="mb-3 space-y-1">
                  <TagList 
                    tags={projectTags} 
                    category="style" 
                    size="sm"
                  />
                  <TagList 
                    tags={projectTags} 
                    category="industry" 
                    size="sm"
                  />
                </div>
                
                <p className="text-sm">
                  Looking for a director who can create a compelling brand
                  campaign that showcases our products in a unique way.
                </p>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}