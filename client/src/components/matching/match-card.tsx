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
  const { data: matchDetails = { 
    overallScore: 0, 
    categoryScores: {
      style: 0,
      industry: 0,
      experience: 0,
      budget: 0,
      availability: 0,
      portfolio: 0,
    },
    explanation: "" 
  }, isLoading: detailsLoading } = useMatchDetails(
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
              <div className="border border-slate-200 p-4 rounded-lg">
                <h4 className="font-medium mb-2 text-[#6A8D8D]">Why They Match</h4>
                <ul className="space-y-2 text-sm">
                  {matchReasons.map((reason, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-[#6A8D8D] mr-2 mt-0.5">•</span>
                      <span className="text-muted-foreground">{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detailsLoading ? (
              <div className="space-y-4">
                <div className="border border-slate-200 p-4 rounded-lg">
                  <div className="h-5 bg-slate-200 rounded animate-pulse w-1/3 mb-4"></div>
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="flex items-center">
                        <div className="h-4 bg-slate-200 rounded animate-pulse w-20 mr-2"></div>
                        <div className="flex-1 mx-2">
                          <div className="h-2 bg-slate-200 rounded animate-pulse"></div>
                        </div>
                        <div className="h-4 bg-slate-200 rounded animate-pulse w-10"></div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="border border-slate-200 p-4 rounded-lg">
                  <div className="h-5 bg-slate-200 rounded animate-pulse w-1/4 mb-3"></div>
                  <div className="h-4 bg-slate-200 rounded animate-pulse w-full mb-2"></div>
                  <div className="h-4 bg-slate-200 rounded animate-pulse w-full mb-2"></div>
                  <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4"></div>
                </div>
              </div>
            ) : matchDetails ? (
              <div className="space-y-4">
                <div className="border border-slate-200 p-4 rounded-lg">
                  <h4 className="font-medium mb-3 text-[#6A8D8D]">Compatibility Breakdown</h4>
                  <div className="space-y-3">
                    {Object.entries(matchDetails.categoryScores).map(([category, score]) => (
                      <div key={category} className="flex items-center">
                        <div className="flex items-center w-28">
                          {getCategoryIcon(category)}
                          <span className="capitalize text-sm">{category}:</span>
                        </div>
                        <div className="flex-1 mx-2">
                          <Progress 
                            value={score} 
                            className="h-2" 
                            indicatorClassName={`${score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                          />
                        </div>
                        <span className={`text-sm font-medium ${getScoreColor(score)}`}>
                          {score}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {matchDetails.explanation && (
                  <div className="border border-slate-200 p-4 rounded-lg">
                    <h4 className="font-medium mb-2 text-[#6A8D8D]">Match Analysis</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{matchDetails.explanation}</p>
                  </div>
                )}
                
                {matchDetails.creativeProfile && (
                  <div className="mt-6 border border-[#6A8D8D]/20 p-5 rounded-lg bg-slate-50">
                    <h4 className="font-medium mb-4 text-[#6A8D8D] text-lg border-b border-[#6A8D8D]/20 pb-2">
                      Creative Profile Analysis
                    </h4>
                    
                    <div className="space-y-5">
                      {matchDetails.creativeProfile.identity && (
                        <div className="group">
                          <h5 className="text-sm font-semibold mb-2 text-[#6A8D8D] flex items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6A8D8D] mr-2"></span>
                            Identity & Background
                          </h5>
                          <p className="text-sm text-muted-foreground leading-relaxed ml-4 pl-2 border-l-2 border-slate-200">
                            {matchDetails.creativeProfile.identity.replace(/[✓✅☑️•◉\-*]/g, '').trim()}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.creativeStyle && (
                        <div className="group">
                          <h5 className="text-sm font-semibold mb-2 text-[#6A8D8D] flex items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6A8D8D] mr-2"></span>
                            Creative Style
                          </h5>
                          <p className="text-sm text-muted-foreground leading-relaxed ml-4 pl-2 border-l-2 border-slate-200">
                            {matchDetails.creativeProfile.creativeStyle.replace(/[✓✅☑️•◉\-*]/g, '').trim()}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.workingApproach && (
                        <div className="group">
                          <h5 className="text-sm font-semibold mb-2 text-[#6A8D8D] flex items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6A8D8D] mr-2"></span>
                            Working Approach
                          </h5>
                          <p className="text-sm text-muted-foreground leading-relaxed ml-4 pl-2 border-l-2 border-slate-200">
                            {matchDetails.creativeProfile.workingApproach.replace(/[✓✅☑️•◉\-*]/g, '').trim()}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.psychologicalTraits && (
                        <div className="group">
                          <h5 className="text-sm font-semibold mb-2 text-[#6A8D8D] flex items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6A8D8D] mr-2"></span>
                            Psychological Traits
                          </h5>
                          <p className="text-sm text-muted-foreground leading-relaxed ml-4 pl-2 border-l-2 border-slate-200">
                            {matchDetails.creativeProfile.psychologicalTraits.replace(/[✓✅☑️•◉\-*]/g, '').trim()}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.marketPositioning && (
                        <div className="group">
                          <h5 className="text-sm font-semibold mb-2 text-[#6A8D8D] flex items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6A8D8D] mr-2"></span>
                            Market Positioning
                          </h5>
                          <p className="text-sm text-muted-foreground leading-relaxed ml-4 pl-2 border-l-2 border-slate-200">
                            {matchDetails.creativeProfile.marketPositioning.replace(/[✓✅☑️•◉\-*]/g, '').trim()}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.projectFitSpecifics && (
                        <div className="group">
                          <h5 className="text-sm font-semibold mb-2 text-[#6A8D8D] flex items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6A8D8D] mr-2"></span>
                            Project Fit Specifics
                          </h5>
                          <p className="text-sm text-muted-foreground leading-relaxed ml-4 pl-2 border-l-2 border-slate-200">
                            {matchDetails.creativeProfile.projectFitSpecifics.replace(/[✓✅☑️•◉\-*]/g, '').trim()}
                          </p>
                        </div>
                      )}
                      
                      {matchDetails.creativeProfile.potentialChallenges && (
                        <div className="group">
                          <h5 className="text-sm font-semibold mb-2 text-[#6A8D8D] flex items-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6A8D8D] mr-2"></span>
                            Potential Challenges
                          </h5>
                          <p className="text-sm text-muted-foreground leading-relaxed ml-4 pl-2 border-l-2 border-slate-200">
                            {matchDetails.creativeProfile.potentialChallenges.replace(/[✓✅☑️•◉\-*]/g, '').trim()}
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