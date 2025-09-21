import * as chrono from 'chrono-node';
import { openai } from '../../utils/openaiClient';
import { 
  TimelineSuggestion, 
  TimelineExtractionResult,
  TimelineCategory,
  TimelineReferenceType 
} from '../../../shared/schema';

interface DateMention {
  text: string;
  sentence: string;
  startIndex: number;
  endIndex: number;
}

export class DateInterpreter {
  constructor() {}

  /**
   * Main entry point for date interpretation
   */
  async interpretTimeline(
    content: string,
    referenceDate?: string
  ): Promise<TimelineExtractionResult> {
    console.log('🔍 [DATE-INTERPRETER] Starting timeline interpretation');
    
    // Step 1: Extract date mentions from content
    const allMentions = this.extractDateMentions(content);
    console.log(`🔍 [DATE-INTERPRETER] Found ${allMentions.length} date mentions`);

    // Step 2: Determine reference date
    const refDate = this.determineReferenceDate(content, referenceDate);
    console.log(`🔍 [DATE-INTERPRETER] Using reference date: ${refDate}`);

    // Step 3: Process each mention with deterministic rules first, then AI for ambiguous cases
    const suggestions: TimelineSuggestion[] = [];
    const ambiguousMentions: DateMention[] = [];
    
    // First pass: Apply deterministic rules to ALL mentions
    for (const mention of allMentions) {
      const ruleSuggestion = this.applyDeterministicRules(mention, refDate);
      if (ruleSuggestion) {
        suggestions.push(ruleSuggestion);
      } else {
        // Collect ambiguous mentions for AI processing
        ambiguousMentions.push(mention);
      }
    }
    
    console.log(`🔍 [DATE-INTERPRETER] Resolved ${suggestions.length} mentions with rules, ${ambiguousMentions.length} ambiguous`);
    
    // PERFORMANCE GUARDRAIL: Limit AI calls to prevent excessive API usage
    const maxAIClassifications = 5;
    const mentionsToClassify = ambiguousMentions.slice(0, maxAIClassifications);
    
    if (ambiguousMentions.length > maxAIClassifications) {
      console.log(`🔍 [DATE-INTERPRETER] Processing ${maxAIClassifications} most relevant ambiguous mentions (${ambiguousMentions.length - maxAIClassifications} skipped for performance)`);
    }
    
    // Second pass: AI classification for top ambiguous mentions only
    for (const mention of mentionsToClassify) {
      const aiSuggestion = await this.classifyWithAI(mention, refDate, content);
      if (aiSuggestion) {
        suggestions.push(aiSuggestion);
      }
    }

    // Step 4: Resolve conflicts and determine top suggestions
    const resolved = this.resolveSuggestions(suggestions);

    console.log(`🔍 [DATE-INTERPRETER] Generated ${suggestions.length} suggestions`);
    
    return {
      suggestions: resolved.suggestions,
      top: resolved.top,
      rawMentions: allMentions.map(m => m.text)
    };
  }

  /**
   * Extract date-related mentions from text using regex and NLP patterns
   */
  private extractDateMentions(content: string): DateMention[] {
    const mentions: DateMention[] = [];
    
    // Patterns for date expressions
    const patterns = [
      // Specific dates: 9/25, Oct 28-29, 10/28-29
      /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:[-–—]\d{1,2})?\b/gi,
      /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?(?:\s*[-–—]\s*\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)?\b/g,
      
      // Relative expressions: next week, asap, end of month
      /\b(?:asap|urgent|immediately|soon|next week|this week|end of (?:month|quarter|year)|eom|eoq|eoy)\b/gi,
      
      // Timeline keywords with dates
      /(?:shoot|bid|award|deadline|due|start|end|delivery|prebid|director calls?|treatments?)\s+(?:date[s]?[:\s]*)?[^\s,]{3,}/gi,
      
      // Week of expressions
      /\bweek of\s+[\w\/\-\d\s]+/gi,
      
      // Need by expressions
      /\bneed(?:ed)?\s+by\s+[\w\/\-\d\s]+/gi
    ];

    // Find sentences with date mentions for context
    const sentences = content.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
    
    patterns.forEach(pattern => {
      const matches = content.matchAll(pattern);
      
      for (const match of matches) {
        if (match[0] && match.index !== undefined) {
          // Find the sentence containing this match
          const sentence = sentences.find(s => s.includes(match[0])) || match[0];
          
          mentions.push({
            text: match[0].trim(),
            sentence,
            startIndex: match.index,
            endIndex: match.index + match[0].length
          });
        }
      }
    });

    // Remove duplicates and sort by position
    return mentions
      .filter((mention, index, array) => 
        array.findIndex(m => m.text.toLowerCase() === mention.text.toLowerCase()) === index
      )
      .sort((a, b) => a.startIndex - b.startIndex);
  }

  /**
   * Determine the best reference date for relative expressions
   */
  private determineReferenceDate(content: string, providedRef?: string): Date {
    if (providedRef) {
      const parsed = new Date(providedRef);
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    }

    // Try to extract email date from content
    const emailDateMatch = content.match(/(?:on|date:)\s*([a-z]{3}\s+\d{1,2},?\s+\d{4})/i);
    if (emailDateMatch) {
      const parsed = new Date(emailDateMatch[1]);
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    }

    // Fallback to current date
    return new Date();
  }

  /**
   * Apply deterministic parsing rules using chrono-node and business logic
   */
  private applyDeterministicRules(mention: DateMention, refDate: Date): TimelineSuggestion | null {
    const text = mention.text.toLowerCase();
    const sentence = mention.sentence.toLowerCase();
    
    // Business rules for common expressions
    if (text.includes('asap') || text.includes('urgent') || text.includes('immediately')) {
      return {
        label: 'ASAP (within 3 business days)',
        category: this.inferCategory(sentence),
        start: this.formatDate(refDate),
        end: this.formatDate(this.addBusinessDays(refDate, 3)),
        reference: { type: 'email', date: this.formatDate(refDate) },
        confidence: 0.9,
        source: 'rule',
        reasoning: 'ASAP typically means within 3 business days',
        rawText: mention.text
      };
    }

    if (text.includes('next week')) {
      const nextMonday = this.getNextWeekStart(refDate);
      const nextSunday = this.addDays(nextMonday, 6);
      
      return {
        label: 'Next week',
        category: this.inferCategory(sentence),
        start: this.formatDate(nextMonday),
        end: this.formatDate(nextSunday),
        reference: { type: 'email', date: this.formatDate(refDate) },
        confidence: 0.95,
        source: 'rule',
        reasoning: 'Next week refers to the following Monday-Sunday',
        rawText: mention.text
      };
    }

    if (text.includes('end of month') || text.includes('eom')) {
      const endOfMonth = this.getEndOfMonth(refDate);
      
      return {
        label: 'End of month',
        category: this.inferCategory(sentence),
        start: this.formatDate(endOfMonth),
        reference: { type: 'email', date: this.formatDate(refDate) },
        confidence: 0.9,
        source: 'rule',
        reasoning: 'End of month refers to the last business day of the current month',
        rawText: mention.text
      };
    }

    // Try chrono-node for specific dates
    const parsed = chrono.parseDate(mention.text, refDate);
    if (parsed && !isNaN(parsed.getTime())) {
      // Check if it's a range
      const chronoResults = chrono.parse(mention.text, refDate);
      const result = chronoResults[0];
      
      if (result) {
        return {
          label: mention.text,
          category: this.inferCategory(sentence),
          start: this.formatDate(result.start.date()),
          end: result.end ? this.formatDate(result.end.date()) : undefined,
          reference: { type: 'document', date: this.formatDate(refDate) },
          confidence: 0.85,
          source: 'rule',
          reasoning: 'Parsed specific date using chrono-node',
          rawText: mention.text
        };
      }
    }

    return null;
  }

  /**
   * Use AI to classify ambiguous date expressions
   */
  private async classifyWithAI(
    mention: DateMention, 
    refDate: Date, 
    fullContent: string
  ): Promise<TimelineSuggestion | null> {
    try {
      const prompt = `You are a date interpreter for project timeline extraction. 

CONTEXT:
- Reference date: ${this.formatDate(refDate)}
- Mention: "${mention.text}"
- Sentence: "${mention.sentence}"

TASK: Interpret this date mention and return a JSON object with these exact fields:

{
  "category": one of ["overallStart", "overallEnd", "deadline", "prebid", "directorCalls", "treatmentsAndBidsDue", "award", "shootWindow", "milestone"],
  "start": "YYYY-MM-DD format",
  "end": "YYYY-MM-DD format or null",
  "confidence": number between 0 and 1,
  "reasoning": "brief explanation"
}

Rules:
- For vague terms, estimate reasonable dates relative to reference date
- "Director calls" typically happen 5-7 days after prebid
- "Treatments due" typically 7-10 days after director calls
- "Award" typically 2-5 days after treatments due
- Shoot dates are usually 2-4 weeks after award
- If range unclear, make start=end

Return ONLY the JSON object, no other text.`;

      console.log('🔍 [DATE-INTERPRETER] Sending to AI for classification');
      
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
        temperature: 0.3
      });

      if (response.choices[0]?.message?.content) {
        let content = response.choices[0].message.content.trim();
        
        // Strip code fences if present
        if (content.startsWith('```')) {
          content = content.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
        }
        
        const aiResult = JSON.parse(content);
        
        return {
          label: mention.text,
          category: aiResult.category as TimelineCategory,
          start: aiResult.start,
          end: aiResult.end,
          reference: { type: 'document', date: this.formatDate(refDate) },
          confidence: aiResult.confidence,
          source: 'ai',
          reasoning: aiResult.reasoning,
          rawText: mention.text
        };
      }
    } catch (error) {
      console.error('🔍 [DATE-INTERPRETER] AI classification failed:', error);
    }

    return null;
  }

  /**
   * Infer timeline category from sentence context
   */
  private inferCategory(sentence: string): TimelineCategory {
    const s = sentence.toLowerCase();
    
    if (s.includes('prebid') || s.includes('pre-bid')) return 'prebid';
    if (s.includes('director call') || s.includes('calls')) return 'directorCalls';
    if (s.includes('treatment') || s.includes('bid') && s.includes('due')) return 'treatmentsAndBidsDue';
    if (s.includes('award')) return 'award';
    if (s.includes('shoot') || s.includes('filming')) return 'shootWindow';
    if (s.includes('deadline') || s.includes('due')) return 'deadline';
    if (s.includes('start')) return 'overallStart';
    if (s.includes('end') || s.includes('finish')) return 'overallEnd';
    
    return 'milestone';
  }

  /**
   * Resolve conflicts between suggestions and determine top picks
   */
  private resolveSuggestions(suggestions: TimelineSuggestion[]): {
    suggestions: TimelineSuggestion[];
    top: { start?: string; end?: string };
  } {
    // Group by category and pick highest confidence
    const byCategory = new Map<TimelineCategory, TimelineSuggestion>();
    
    suggestions.forEach(suggestion => {
      const existing = byCategory.get(suggestion.category);
      if (!existing || suggestion.confidence > existing.confidence) {
        byCategory.set(suggestion.category, suggestion);
      }
    });

    const resolved = Array.from(byCategory.values());
    
    // Determine overall start/end from resolved suggestions
    const dates = resolved
      .map(s => ({ start: new Date(s.start), end: s.end ? new Date(s.end) : null }))
      .filter(d => !isNaN(d.start.getTime()));
    
    const overallStart = dates.length > 0 
      ? this.formatDate(new Date(Math.min(...dates.map(d => d.start.getTime()))))
      : undefined;
      
    const overallEnd = dates.length > 0 && dates.some(d => d.end)
      ? this.formatDate(new Date(Math.max(...dates.filter(d => d.end).map(d => d.end!.getTime()))))
      : undefined;

    return {
      suggestions: resolved.sort((a, b) => b.confidence - a.confidence),
      top: { start: overallStart, end: overallEnd }
    };
  }

  // Utility functions
  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  private addBusinessDays(date: Date, days: number): Date {
    const result = new Date(date);
    let addedDays = 0;
    
    while (addedDays < days) {
      result.setDate(result.getDate() + 1);
      // Skip weekends (0 = Sunday, 6 = Saturday)
      if (result.getDay() !== 0 && result.getDay() !== 6) {
        addedDays++;
      }
    }
    
    return result;
  }

  private getNextWeekStart(date: Date): Date {
    const result = new Date(date);
    const daysUntilMonday = (7 - result.getDay() + 1) % 7 || 7;
    result.setDate(result.getDate() + daysUntilMonday);
    return result;
  }

  private getEndOfMonth(date: Date): Date {
    const result = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    // If it's a weekend, go to previous Friday
    while (result.getDay() === 0 || result.getDay() === 6) {
      result.setDate(result.getDate() - 1);
    }
    return result;
  }
}