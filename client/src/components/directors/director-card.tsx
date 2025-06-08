import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, calculateMatchPercentage, truncateText } from "@/lib/utils";
import { ROUTES } from "@/lib/constants";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface Tag {
  id: number;
  name: string;
}

interface Director {
  id: number;
  name: string;
  location: string;
  bio?: string;
  profileImageUrl?: string;
  tags: Tag[];
  reelUrl?: string;
  reelThumbnail?: string;
  matchScore?: number;
}

interface DirectorCardProps {
  director: Director;
  onShortlist?: (directorId: number) => void;
}

export function DirectorCard({ director, onShortlist }: DirectorCardProps) {
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden flex flex-col">
      <div className="relative aspect-video">
        <img
          src={director.reelThumbnail || "https://via.placeholder.com/600x338?text=No+Reel+Available"}
          alt={`${director.name}'s reel thumbnail`}
          className="w-full h-full object-cover"
        />
        {director.reelUrl && (
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.button
              type="button"
              onClick={() => setVideoModalOpen(true)}
              className="bg-white bg-opacity-75 p-3 rounded-full hover:bg-opacity-100 transition-all duration-200"
              whileTap={{ scale: 0.85 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Play className="h-8 w-8 text-primary" />
            </motion.button>
          </div>
        )}
      </div>

      <div className="p-5 flex-grow">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{director.name}</h3>
            <p className="text-sm text-gray-500">{director.location}</p>
          </div>
          {director.matchScore !== undefined && (
            <div className="flex items-center">
              <Badge variant="blue" size="sm">
                {calculateMatchPercentage(director.matchScore)}% Match
              </Badge>
            </div>
          )}
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap gap-2">
            {director.tags.map((tag) => (
              <Badge key={tag.id} variant="gray" size="sm">
                {tag.name}
              </Badge>
            ))}
          </div>
        </div>

        {director.bio && (
          <div className="mt-4">
            <p className="text-sm text-gray-600">{truncateText(director.bio, 100)}</p>
          </div>
        )}
      </div>

      <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex justify-between">
        <Button variant="outline" size="sm" asChild>
          <Link href={ROUTES.DIRECTOR_PROFILE(director.id)}>View Profile</Link>
        </Button>
        {onShortlist && (
          <Button size="sm" onClick={() => onShortlist(director.id)}>
            <Plus className="h-4 w-4 mr-1" />
            Shortlist
          </Button>
        )}
      </div>

      {director.reelUrl && (
        <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
          <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden bg-black">
            <div className="aspect-video w-full">
              <iframe
                src={`${director.reelUrl}?autoplay=1`}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
                title={`${director.name}'s showreel`}
              ></iframe>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function Plus(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 4v16m8-8H4" />
    </svg>
  );
}
