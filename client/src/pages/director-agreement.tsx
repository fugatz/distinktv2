import React from "react";
import { PageContainer } from "@/components/layout/page-container";

export default function DirectorAgreementPage() {
  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  return (
    <PageContainer>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="prose prose-zinc dark:prose-invert max-w-none">
          <h1 className="text-4xl font-bold mb-6">DIRECTOR AGREEMENT</h1>
          
          <p className="mb-6">
            This Director Agreement (the "Agreement") is entered into between Distinkt.co, a talent agency with its principal place of business in Los Angeles, California ("Agency"), and the undersigned Director ("Director").
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">1. ENGAGEMENT</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.1 Appointment</h3>
          <p className="mb-4">
            Director hereby appoints Agency as Director's exclusive talent agency with respect to any and all engagements sourced through the Distinkt.co platform ("Platform Engagements"). This appointment grants Agency the exclusive right to negotiate and secure Platform Engagements on Director's behalf.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.2 Scope of Exclusivity</h3>
          <p className="mb-4">
            This exclusivity applies only to engagements initially introduced to Director through the Distinkt.co platform. Director remains free to secure work through other channels and representation for engagements not sourced through the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.3 Term</h3>
          <p className="mb-4">
            This Agreement shall commence upon Director's acceptance and shall continue until terminated pursuant to the terms herein.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">2. AGENCY SERVICES</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.1 Representation Services</h3>
          <p className="mb-4">
            Agency agrees to provide the following services to Director:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Market Director's services to potential clients through the Distinkt.co platform</li>
            <li>Match Director with appropriate project opportunities based on skills, style, and availability</li>
            <li>Facilitate introductions to potential clients</li>
            <li>Assist with negotiation of engagement terms when requested</li>
            <li>Provide administrative support for contracting and payment processing</li>
            <li>Offer curation and guidance to enhance Director's marketability</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.2 Platform Access</h3>
          <p className="mb-4">
            Agency will provide Director with access to the Distinkt.co platform, allowing Director to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Create and maintain a professional profile</li>
            <li>Upload and showcase portfolio materials</li>
            <li>Set availability parameters</li>
            <li>Receive project invitations</li>
            <li>Submit treatments and proposals</li>
            <li>Communicate with potential clients</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">3. COMPENSATION AND PAYMENT</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.1 Agency Commission</h3>
          <p className="mb-4">
            Director agrees that Agency will deduct a commission equal to ten percent (10%) of all gross compensation earned by Director for any Platform Engagement. "Gross compensation" includes all forms of compensation received for a Platform Engagement, including but not limited to fees, royalties, residuals, and deferred compensation. Director understands and acknowledges that this commission is deducted from Director's compensation and is not added on top of the client's payment.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.2 Payment Obligation</h3>
          <p className="mb-4">
            Director explicitly acknowledges and agrees that:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>If Agency introduces Director to a client through the Platform and Director is selected for an engagement, Director is obligated to pay Agency the agreed-upon commission.</li>
            <li>This payment obligation applies even if the final contract negotiations occur outside the Platform or if the engagement extends beyond the initial project scope.</li>
            <li>The obligation to pay commission continues for any follow-on work with the same client for a period of twenty-four (24) months following the initial introduction.</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.3 Payment Process</h3>
          <p className="mb-4">
            Unless otherwise agreed in writing:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Agency will invoice the client directly for Director's services.</li>
            <li>Upon receipt of payment from the client, Agency will calculate Director's compensation by deducting the ten percent (10%) commission from the total amount received.</li>
            <li>Agency will remit to Director the remaining ninety percent (90%) of the payment received.</li>
            <li>Agency will provide Director with a detailed accounting of all payments received and commissions deducted.</li>
            <li>Payment to Director will be made within fifteen (15) business days of Agency's receipt of payment from the client.</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.4 Late Payments</h3>
          <p className="mb-4">
            If Director receives payment directly from a client for a Platform Engagement, Director shall promptly notify Agency and remit the applicable commission to Agency within five (5) business days. Failure to do so may result in late fees equal to 1.5% of the commission amount per month.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">4. DIRECTOR OBLIGATIONS</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.1 Exclusive Agency Acknowledgment</h3>
          <p className="mb-4">
            Director acknowledges that for all Platform Engagements, Agency acts as Director's exclusive talent agency. Director agrees not to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Negotiate Platform Engagements directly with clients introduced through the Platform</li>
            <li>Engage other representatives to negotiate on Director's behalf for Platform Engagements</li>
            <li>Attempt to circumvent Agency's commission by redirecting Platform Engagements outside the Platform</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.2 Professional Conduct</h3>
          <p className="mb-4">
            Director agrees to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Maintain professional standards in all interactions with clients</li>
            <li>Respond promptly to project invitations and communications</li>
            <li>Deliver work of professional quality consistent with Director's portfolio</li>
            <li>Adhere to agreed-upon project timelines and specifications</li>
            <li>Notify Agency promptly of any issues or disputes with clients</li>
            <li>Not engage in any conduct that would reflect negatively on Agency</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.3 Portfolio and Profile Maintenance</h3>
          <p className="mb-4">
            Director agrees to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Provide accurate information for their Platform profile</li>
            <li>Update portfolio materials regularly to reflect current capabilities</li>
            <li>Maintain current availability status on the Platform</li>
            <li>Promptly update contact and payment information as needed</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">5. INTELLECTUAL PROPERTY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.1 Director's Content</h3>
          <p className="mb-4">
            Director retains all intellectual property rights to their portfolio materials, treatments, and creative work. Director grants Agency a limited license to use such materials for marketing and matching purposes on the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.2 Client Engagements</h3>
          <p className="mb-4">
            Intellectual property rights with respect to work created for clients shall be governed by the specific agreements between Director and clients. Agency will not claim any ownership interest in such work.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">6. CONFIDENTIALITY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.1 Confidential Information</h3>
          <p className="mb-4">
            Director agrees to maintain the confidentiality of all proprietary information disclosed by Agency or clients, including but not limited to client lists, project briefs, creative concepts, and business strategies.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.2 Non-Disclosure</h3>
          <p className="mb-4">
            Director shall not disclose confidential information to any third party without prior written consent, except as required by law or court order.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">7. TERM AND TERMINATION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.1 Term</h3>
          <p className="mb-4">
            This Agreement shall remain in effect until terminated by either party in accordance with the terms herein.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.2 Termination by Director</h3>
          <p className="mb-4">
            Director may terminate this Agreement by providing thirty (30) days' written notice to Agency. Such termination shall not affect Director's obligation to pay commissions on any Platform Engagements secured or introduced prior to the effective date of termination.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.3 Termination by Agency</h3>
          <p className="mb-4">
            Agency may terminate this Agreement:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>With thirty (30) days' written notice to Director</li>
            <li>Immediately for material breach by Director</li>
            <li>Immediately if Director engages in conduct that could damage Agency's reputation</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.4 Post-Termination Obligations</h3>
          <p className="mb-4">
            Following termination:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Director shall remain obligated to pay commissions on any Platform Engagements secured or introduced prior to termination</li>
            <li>Director shall remain obligated to pay commissions on follow-on work as specified in Section 3.2</li>
            <li>Agency shall continue to process payments for ongoing Platform Engagements</li>
            <li>Confidentiality obligations shall survive termination</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">8. REPRESENTATIONS AND WARRANTIES</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.1 Director Representations</h3>
          <p className="mb-4">
            Director represents and warrants that:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Director has the legal capacity to enter into this Agreement</li>
            <li>All information provided to Agency is accurate and complete</li>
            <li>Director's portfolio materials do not infringe on any third-party rights</li>
            <li>Director has the necessary skills and experience to perform the services offered</li>
            <li>Director will comply with all applicable laws, regulations, and industry standards</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.2 Agency Representations</h3>
          <p className="mb-4">
            Agency represents and warrants that:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Agency has the legal authority to enter into this Agreement</li>
            <li>Agency will use commercially reasonable efforts to market Director's services</li>
            <li>Agency will comply with all applicable laws and regulations governing talent agencies</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">9. LIMITATION OF LIABILITY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">9.1 No Guarantee of Engagements</h3>
          <p className="mb-4">
            Agency does not guarantee that Director will receive any particular number of project opportunities or secure any engagements through the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">9.2 Limitation of Damages</h3>
          <p className="mb-4 uppercase">
            Neither party shall be liable for any indirect, incidental, special, exemplary, or consequential damages arising out of or in connection with this agreement, even if advised of the possibility of such damages.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">9.3 Cap on Liability</h3>
          <p className="mb-4 uppercase">
            Agency's total liability to director under this agreement shall not exceed the amount of commissions received by agency from director in the twelve (12) months preceding the event giving rise to liability.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">10. DISPUTE RESOLUTION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.1 Informal Resolution</h3>
          <p className="mb-4">
            The parties shall attempt in good faith to resolve any dispute arising out of or relating to this Agreement informally through negotiation between authorized representatives.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.2 Mediation</h3>
          <p className="mb-4">
            If the dispute cannot be resolved through informal negotiation, the parties agree to submit the dispute to mediation before resorting to arbitration or litigation.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.3 Arbitration</h3>
          <p className="mb-4">
            For any claim where the total amount in dispute is less than two hundred fifty thousand dollars ($250,000), the parties agree to resolve the dispute through binding arbitration administered by the American Arbitration Association under its Commercial Arbitration Rules.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.4 JAMS Arbitration for Larger Claims</h3>
          <p className="mb-4">
            For any claim where the total amount in dispute is equal to or greater than two hundred fifty thousand dollars ($250,000), the parties agree to resolve the dispute through binding arbitration administered by JAMS pursuant to its Comprehensive Arbitration Rules and Procedures.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.5 Arbitration Location and Judgment</h3>
          <p className="mb-4">
            Any arbitration shall take place in Los Angeles, California, and judgment on the award rendered by the arbitrator(s) may be entered in any court having jurisdiction thereof.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.6 Costs of Dispute Resolution</h3>
          <p className="mb-4">
            The prevailing party in any dispute resolution proceeding shall be entitled to recover its reasonable attorneys' fees and costs.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">11. GENERAL PROVISIONS</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.1 Governing Law</h3>
          <p className="mb-4">
            This Agreement shall be governed by and construed in accordance with the laws of the State of California, without regard to its conflict of law principles.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.2 Talent Agency Regulations</h3>
          <p className="mb-4">
            Agency shall comply with all applicable laws and regulations governing talent agencies, including maintaining appropriate licenses. Director acknowledges that this Agreement is subject to the Talent Agency provisions of the California Labor Code and applicable regulations.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.3 Entire Agreement</h3>
          <p className="mb-4">
            This Agreement constitutes the entire understanding between the parties concerning the subject matter hereof and supersedes all prior agreements, understandings, or negotiations.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.4 Modification</h3>
          <p className="mb-4">
            This Agreement may only be modified by a written instrument executed by both parties.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.5 No Assignment</h3>
          <p className="mb-4">
            Director may not assign this Agreement or any rights or obligations hereunder without the prior written consent of Agency. Agency may assign this Agreement to a successor in interest.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.6 Severability</h3>
          <p className="mb-4">
            If any provision of this Agreement is found to be invalid or unenforceable, the remaining provisions shall remain in full force and effect.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.7 No Waiver</h3>
          <p className="mb-4">
            The failure of either party to enforce any provision of this Agreement shall not be construed as a waiver of such provision or the right to enforce it at a later time.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.8 Relationship of Parties</h3>
          <p className="mb-4">
            Nothing in this Agreement shall be construed as creating an employer-employee relationship, partnership, or joint venture between the parties. Director acknowledges their status as an independent contractor.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.9 Force Majeure</h3>
          <p className="mb-4">
            Neither party shall be liable for any failure or delay in performance due to circumstances beyond their reasonable control, including but not limited to acts of God, natural disasters, pandemic, war, terrorism, riots, embargoes, or strikes.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.10 Notices</h3>
          <p className="mb-4">
            All notices under this Agreement shall be in writing and delivered by email with confirmation of receipt, personal delivery, nationally recognized overnight courier, or certified mail to the addresses specified by the parties.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.11 Survival</h3>
          <p className="mb-4">
            Sections 3, 5, 6, 7.4, 9, 10, and 11 shall survive the termination of this Agreement.
          </p>
          
          <div className="mt-12 mb-8 border-t pt-8 border-gray-200 dark:border-gray-700">
            <p className="font-semibold">
              IN WITNESS WHEREOF, the parties have executed this Agreement as of the date of Director's acceptance.
            </p>
            
            <div className="mt-6">
              <p className="font-semibold">AGENCY:</p>
              <p>Distinkt.co</p>
              <p>Los Angeles, CA, USA</p>
            </div>
            
            <div className="mt-6">
              <p className="font-semibold">DIRECTOR:</p>
              <p>By accepting this agreement during the registration process, you acknowledge that you have read, understood, and agree to be bound by all terms and conditions outlined above.</p>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}