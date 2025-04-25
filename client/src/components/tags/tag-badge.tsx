import { type Tag } from "@/hooks/use-tags";

// Define size classes outside of components for reuse
const sizeClasses = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-3 py-1 text-sm",
  lg: "px-4 py-1.5 text-base"
};

interface TagBadgeProps {
  tag: Tag;
  onRemove?: () => void;
  size?: "sm" | "md" | "lg";
  showType?: boolean;
}

export function TagBadge({ 
  tag, 
  onRemove, 
  size = "md", 
  showType = false 
}: TagBadgeProps) {
  return (
    <div
      className={`flex items-center gap-1 rounded-full 
        ${sizeClasses[size]}
        ${tag.type === 'curator' 
          ? 'bg-blue-100 text-blue-800 border border-blue-300'
          : 'bg-gray-100 text-gray-800 border border-gray-300'
        }`}
    >
      <span>
        {tag.name}
        {showType && tag.type === 'curator' && (
          <span className="ml-1 inline-flex items-center font-semibold text-xs rounded-full">
            ✓
          </span>
        )}
      </span>
      
      {onRemove && (
        <button
          onClick={onRemove}
          className="ml-1 text-gray-500 hover:text-gray-800 focus:outline-none"
          aria-label="Remove tag"
        >
          ×
        </button>
      )}
    </div>
  );
}

interface TagListProps {
  tags: Tag[];
  category?: string;
  onRemoveTag?: (tagId: number) => void;
  size?: "sm" | "md" | "lg";
  showType?: boolean;
  maxTags?: number;
}

export function TagList({
  tags,
  category,
  onRemoveTag,
  size = "sm",
  showType = false,
  maxTags = undefined
}: TagListProps) {
  // Filter by category if provided
  const filteredTags = category 
    ? tags.filter(tag => tag.category === category)
    : tags;
  
  // If maxTags is defined, only show that many tags
  const displayTags = maxTags !== undefined 
    ? filteredTags.slice(0, maxTags) 
    : filteredTags;
  
  const remaining = filteredTags.length - displayTags.length;
  
  if (filteredTags.length === 0) {
    return null;
  }
  
  return (
    <div className="flex flex-wrap gap-2">
      {displayTags.map(tag => (
        <TagBadge
          key={tag.id}
          tag={tag}
          size={size}
          showType={showType}
          onRemove={onRemoveTag ? () => onRemoveTag(tag.id) : undefined}
        />
      ))}
      
      {remaining > 0 && (
        <div className={`
          ${sizeClasses[size]} 
          rounded-full bg-gray-100 text-gray-800 border border-gray-300
        `}>
          +{remaining} more
        </div>
      )}
    </div>
  );
}