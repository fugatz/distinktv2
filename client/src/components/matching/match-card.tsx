import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useMatchDetails } from "@/hooks/use-ai-matching";
import { 
  User, 
  ChevronDown, 
  ChevronUp, 
  Star, 
  Clock, 
  DollarSign, 
  ThumbsUp, 
  Film, 
  Palette 
} from "lucide-react";

interface MatchCardProps {
  directorId: number;
  directorName: string;
  profileImage?: string;
  projectId: number;
  matchScore: number;
  matchReasons: string[];
  matchTags: string[];
  onAddToShortlist?: () => void;
  alreadyShortlisted?: boolean;
}

export function MatchCard({
  directorId,
  directorName,
  profileImage,
  projectId,
  matchScore,
  matchReasons,
  matchTags,
  onAddToShortlist,
  alreadyShortlisted = false
}: MatchCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { data: matchDetails, isLoading: detailsLoading } = useMatchDetails(
    expanded ? projectId : undefined, 
    expanded ? directorId : undefined
  );

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "style":
        return <Palette className="h-4 w-4 mr-1" />;
      case "industry":
        return <Film className="h-4 w-4 mr-1" />;
      case "experience":
        return <Star className="h-4 w-4 mr-1" />;
      case "budget":
        return <DollarSign className="h-4 w-4 mr-1" />;
      case "availability":
        return <Clock className="h-4 w-4 mr-1" />;
      case "portfolio":
        return <ThumbsUp className="h-4 w-4 mr-1" />;
      default:
        return null;
    }
  };

  return (
    <Card className="w-full mb-4">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center">
          {profileImage ? (
            <img 
              src={profileImage} 
              alt={directorName} 
              className="h-10 w-10 rounded-full mr-3" 
            />
          ) : (
            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center mr-3">
              <User className="h-6 w-6 text-gray-500" />
            </div>
          )}
          <div>
            <CardTitle className="text-lg">{directorName}</CardTitle>
            <div className="flex items-center">
              <span className={`text-xl font-bold ${getScoreColor(matchScore)}`}>
                {matchScore}%
              </span>
              <span className="text-sm text-muted-foreground ml-2">match score</span>
            </div>
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? (
            <>
              <ChevronUp className="h-4 w-4 mr-1" /> Less
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4 mr-1" /> More
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="flex flex-wrap gap-1 mb-2">
          {matchTags.slice(0, 5).map((tag, index) => (
            <Badge key={index} variant="outline">
              {tag}
            </Badge>
          ))}
          {matchTags.length > 5 && (
            <Badge variant="outline">+{matchTags.length - 5} more</Badge>
          )}
        </div>

        {expanded && (
          <div className="mt-4 space-y-4">
            {matchReasons.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Why they match:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {matchReasons.map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}

            {detailsLoading ? (
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
              </div>
            ) : matchDetails ? (
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Compatibility breakdown:</h4>
                  <div className="space-y-2">
                    {Object.entries(matchDetails.categoryScores).map(([category, score]) => (
                      <div key={category} className="flex items-center">
                        <div className="flex items-center w-28">
                          {getCategoryIcon(category)}
                          <span className="capitalize text-sm">{category}:</span>
                        </div>
                        <div className="flex-1 mx-2">
                          <Progress value={score} className="h-2" />
                        </div>
                        <span className={`text-sm font-medium ${getScoreColor(score)}`}>
                          {score}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {matchDetails.explanation && (
                  <div>
                    <h4 className="font-medium mb-1">Match Analysis:</h4>
                    <p className="text-sm text-muted-foreground">{matchDetails.explanation}</p>
                  </div>
                )}
                
                {matchDetails.creativeProfile && (
                  <div className="mt-6 border p-4 rounded-lg bg-slate-50">
                    <h4 className="font-medium mb-3 text-[#6A8D8D]">Creative Profile Analysis</h4>
                    
                    <div className="space-y-4">
                      {matchDetails.creativeProfile.identity && (
                        <div>
                          <h5 className="text-sm font-semibold mb-1">Identity & Background</h5>
                          <p className="text-sm text-muted-foreground">
                            {matchDetails.creativeProfile.identity.replace(/[✓✅☑️•◉]/g, '')}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.creativeStyle && (
                        <div>
                          <h5 className="text-sm font-semibold mb-1">Creative Style</h5>
                          <p className="text-sm text-muted-foreground">
                            {matchDetails.creativeProfile.creativeStyle.replace(/[✓✅☑️•◉]/g, '')}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.workingApproach && (
                        <div>
                          <h5 className="text-sm font-semibold mb-1">Working Approach</h5>
                          <p className="text-sm text-muted-foreground">
                            {matchDetails.creativeProfile.workingApproach.replace(/[✓✅☑️•◉]/g, '')}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.psychologicalTraits && (
                        <div>
                          <h5 className="text-sm font-semibold mb-1">Psychological Traits</h5>
                          <p className="text-sm text-muted-foreground">
                            {matchDetails.creativeProfile.psychologicalTraits.replace(/[✓✅☑️•◉]/g, '')}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.marketPositioning && (
                        <div>
                          <h5 className="text-sm font-semibold mb-1">Market Positioning</h5>
                          <p className="text-sm text-muted-foreground">
                            {matchDetails.creativeProfile.marketPositioning.replace(/[✓✅☑️•◉]/g, '')}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.projectFitSpecifics && (
                        <div>
                          <h5 className="text-sm font-semibold mb-1">Project Fit Specifics</h5>
                          <p className="text-sm text-muted-foreground">
                            {matchDetails.creativeProfile.projectFitSpecifics.replace(/[✓✅☑️•◉]/g, '')}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.potentialChallenges && (
                        <div>
                          <h5 className="text-sm font-semibold mb-1">Potential Challenges</h5>
                          <p className="text-sm text-muted-foreground">
                            {matchDetails.creativeProfile.potentialChallenges.replace(/[✓✅☑️•◉]/g, '')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </CardContent>

      {onAddToShortlist && (
        <CardFooter className="pt-0">
          <Button 
            variant={alreadyShortlisted ? "secondary" : "default"} 
            className="w-full" 
            onClick={onAddToShortlist}
            disabled={alreadyShortlisted}
          >
            {alreadyShortlisted ? 'Already Shortlisted' : 'Add to Shortlist'}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}