import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Clock, CheckCircle, AlertCircle, Users, Bot, Send, UserCheck } from 'lucide-react';

const ProcessFlow = () => {
  const [expandedPhases, setExpandedPhases] = useState({
    matching: true,
    curation: true,
    availability: true,
    shortlist: true,
    pitch: true,
    selection: true
  });

  const togglePhase = (phase) => {
    setExpandedPhases(prev => ({ ...prev, [phase]: !prev[phase] }));
  };

  const phases = [
    {
      id: 'matching',
      name: 'AI Matching Phase',
      icon: <Bot className="w-5 h-5" />,
      color: 'bg-blue-100 border-blue-300',
      steps: [
        {
          title: 'Admin Initiates AI Matching',
          description: 'Admin clicks "AI Matching" button for submitted project',
          status: 'project.status = "matching_initiated"',
          updates: [
            'matchingAnalytics record created',
            'aiMatchingConfigurations record created',
            'project.matchingStartedAt = timestamp'
          ]
        },
        {
          title: 'Rules-Based Match (Instant)',
          description: 'System executes predefined rules using existing talent profiles',
          status: 'matchingAnalytics.processingStatus = "rules_complete"',
          updates: [
            'Query directorProfiles/photographerProfiles/editorProfiles/creatorProfiles',
            'Apply projectRoleRequirements filters',
            'Set matchingAnalytics.matchingFactors (budget, location, style, experience)'
          ]
        },
        {
          title: 'AI Match Processing',
          description: 'AI algorithm analyzes project requirements and talent profiles',
          status: 'aiMatchingConfigurations.status = "running"',
          updates: [
            'Process in batches per aiMatchingConfigurations.batchSize',
            'creatorProjectMatches records created with matchScore',
            'aiAnalysis JSON populated with detailed scoring'
          ]
        },
        {
          title: 'Combine Results',
          description: 'Merge rules-based and AI matches, calculate final scores',
          status: 'aiMatchingConfigurations.status = "completed"',
          updates: [
            'matchingAnalytics.compatibilityScore calculated',
            'creatorProjectMatches.matchStatus = "pending"',
            'Update aiMatchingConfigurations.totalMatched count'
          ]
        }
      ]
    },
    {
      id: 'curation',
      name: 'Admin Curation Phase',
      icon: <UserCheck className="w-5 h-5" />,
      color: 'bg-purple-100 border-purple-300',
      steps: [
        {
          title: 'Present Matches to Admin',
          description: 'Display matches grouped by recommendationTier',
          status: 'project.status = "admin_review"',
          updates: [
            'Show creatorProjectMatches with matchScore and matchReason',
            'Display aiAnalysis strengths and concerns',
            'Group by recommendationTier (perfect, strong, good, possible)'
          ]
        },
        {
          title: 'Admin Curates List',
          description: 'Admin reviews and modifies the match list',
          status: 'project.status = "admin_curation"',
          updates: [
            'creatorProjectMatches.matchStatus updated',
            'Admin can add manual matches via creatorProjectMatches',
            'Set adminApproved flag on selected matches'
          ]
        },
        {
          title: 'Finalize Match List',
          description: 'Admin approves final list for availability check',
          status: 'project.status = "availability_pending"',
          updates: [
            'creatorProjectMatches.matchStatus = "presented" for approved',
            'project.curatedAt = timestamp',
            'Count of approved matches stored'
          ]
        }
      ]
    },
    {
      id: 'availability',
      name: 'Availability Check Phase',
      icon: <Clock className="w-5 h-5" />,
      color: 'bg-green-100 border-green-300',
      steps: [
        {
          title: 'Create Availability Checks',
          description: 'System creates availabilityChecks records for each talent',
          status: 'project.status = "availability_check_sent"',
          updates: [
            'availabilityChecks records created for each approved match',
            'Set responseDeadline based on project timeline',
            'emailSentAt = timestamp'
          ]
        },
        {
          title: 'Talent Responds',
          description: 'Talent indicates availability and interest level',
          status: 'availabilityChecks.status = "responded"',
          updates: [
            'availabilityChecks.interestLevel = 1-5 scale',
            'availabilityChecks.responseReceivedAt = timestamp',
            'Optional: quotedRate, proposedTimeline, availabilityNotes'
          ]
        },
        {
          title: 'Compile Available Talent',
          description: 'System aggregates positive responses',
          status: 'project.status = "availability_complete"',
          updates: [
            'Filter availabilityChecks where interestLevel >= 3',
            'Update creatorProjectMatches.creatorResponse = "interested"',
            'Generate availability summary report'
          ]
        }
      ]
    },
    {
      id: 'shortlist',
      name: 'Client Shortlisting Phase',
      icon: <Users className="w-5 h-5" />,
      color: 'bg-yellow-100 border-yellow-300',
      steps: [
        {
          title: 'Present to Client',
          description: 'Available talent presented to client with match insights',
          status: 'project.status = "client_review"',
          updates: [
            'Show talent with positive availabilityChecks responses',
            'Include creatorProjectMatches.aiAnalysis insights',
            'Display portfolioItems/photographerPortfolioItems/editorPortfolioItems'
          ]
        },
        {
          title: 'Client Creates Shortlist',
          description: 'Client selects talent for treatment/pitch phase',
          status: 'shortlists records created',
          updates: [
            'shortlists.status = "active"',
            'creatorProjectMatches.clientResponse = "shortlisted"',
            'matchingAnalytics.selectedForShortlist = true'
          ]
        },
        {
          title: 'Notify Shortlisted Talent',
          description: 'System notifies selected talent',
          status: 'project.status = "shortlist_notified"',
          updates: [
            'availabilityChecks.shortlistedAt = timestamp',
            'Send notification to shortlisted talent',
            'Grant access to projectDocuments'
          ]
        }
      ]
    },
    {
      id: 'pitch',
      name: 'Treatment/Pitch Phase',
      icon: <Send className="w-5 h-5" />,
      color: 'bg-indigo-100 border-indigo-300',
      steps: [
        {
          title: 'Talent Accesses Brief',
          description: 'Shortlisted talent reviews full project details',
          status: 'treatments.status = "in_progress"',
          updates: [
            'Access granted to projectDocuments',
            'treatments record created with deadline',
            'Track material access via audit log'
          ]
        },
        {
          title: 'Submit Treatment/Pitch',
          description: 'Talent uploads treatment via existing system',
          status: 'treatments.status = "submitted"',
          updates: [
            'treatments.submittedAt = timestamp',
            'treatments.content populated',
            'availabilityChecks.treatmentSubmitted = true',
            'availabilityChecks.treatmentUrl linked'
          ]
        },
        {
          title: 'Treatment Review Ready',
          description: 'All treatments collected for client review',
          status: 'project.status = "treatments_ready"',
          updates: [
            'Count of submitted treatments',
            'Late submissions flagged',
            'Compile treatment package for client'
          ]
        }
      ]
    },
    {
      id: 'selection',
      name: 'Selection & Award Phase',
      icon: <CheckCircle className="w-5 h-5" />,
      color: 'bg-red-100 border-red-300',
      steps: [
        {
          title: 'Client Reviews Treatments',
          description: 'Client evaluates all submitted treatments',
          status: 'project.status = "selection_in_progress"',
          updates: [
            'Track client viewing activity',
            'treatments.clientViewedAt = timestamp',
            'Optional client scoring/feedback'
          ]
        },
        {
          title: 'Winner Selected',
          description: 'Client selects winning talent',
          status: 'project.status = "winner_selected"',
          updates: [
            'treatments.selected = true',
            'creatorProjectMatches.matchStatus = "selected"',
            'matchingAnalytics.finalOutcome = "hired"',
            'project.awardedTo = user_id'
          ]
        },
        {
          title: 'Project Awarded',
          description: 'Contract negotiations and project kickoff',
          status: 'project.status = "awarded"',
          updates: [
            'project.awardDate = timestamp',
            'Update projectMetrics with selection data',
            'Trigger contract/payment workflows'
          ]
        }
      ]
    }
  ];

  return (
    <div className="max-w-6xl mx-auto p-6 bg-gray-50 rounded-lg">
      <h1 className="text-3xl font-bold mb-8 text-center text-gray-800">AI Talent Matching Process Flow</h1>
      
      <div className="mb-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
        <h3 className="font-semibold text-amber-800 mb-2">Schema-Aligned Implementation</h3>
        <p className="text-sm text-amber-700">This flow uses your existing database tables and field names to minimize code changes:</p>
        <ul className="text-sm text-amber-700 mt-2 space-y-1">
          <li>• Uses existing <code>availabilityChecks</code> table with current fields</li>
          <li>• Leverages <code>creatorProjectMatches</code> for AI matching results</li>
          <li>• Works with <code>matchingAnalytics</code> for compatibility scoring</li>
          <li>• Supports all talent types via existing profile tables</li>
          <li>• Integrates with <code>treatments</code> and <code>shortlists</code> tables</li>
        </ul>
      </div>
      
      <div className="space-y-4">
        {phases.map((phase) => (
          <div key={phase.id} className={`border-2 rounded-lg overflow-hidden ${phase.color}`}>
            <button
              onClick={() => togglePhase(phase.id)}
              className="w-full px-6 py-4 flex items-center justify-between hover:bg-opacity-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                {phase.icon}
                <h2 className="text-xl font-semibold text-gray-800">{phase.name}</h2>
              </div>
              {expandedPhases[phase.id] ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
            
            {expandedPhases[phase.id] && (
              <div className="px-6 pb-4">
                {phase.steps.map((step, index) => (
                  <div key={index} className="mt-4 bg-white rounded-lg p-4 shadow-sm">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-sm font-semibold">
                        {index + 1}
                      </div>
                      <div className="flex-grow">
                        <h3 className="font-semibold text-gray-800 mb-1">{step.title}</h3>
                        <p className="text-gray-600 text-sm mb-2">{step.description}</p>
                        
                        <div className="mt-3 space-y-2">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-orange-500" />
                            <span className="text-xs font-mono bg-orange-100 px-2 py-1 rounded">
                              {step.status}
                            </span>
                          </div>
                          
                          <div className="space-y-1">
                            {step.updates.map((update, idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                <CheckCircle className="w-4 h-4 text-green-500" />
                                <span className="text-xs font-mono bg-green-100 px-2 py-1 rounded">
                                  {update}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      
      <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-semibold text-blue-800 mb-2">Key Implementation Notes:</h3>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• All status updates use existing enum values from your schema</li>
          <li>• Multi-role support via role field in projectRoleRequirements</li>
          <li>• Existing messaging system handles all notifications</li>
          <li>• No new tables required - only new status values and workflows</li>
        </ul>
      </div>
    </div>
  );
};

export default ProcessFlow;