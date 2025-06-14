import { GoogleReCaptchaProvider } from "react-google-recaptcha-v3";
import { ContactFormWithCaptcha } from "@/components/ContactFormWithCaptcha";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Helmet } from 'react-helmet';
import { Badge } from "@/components/ui/badge";
import { Mail, Phone } from "lucide-react";

export default function ContactPage() {
  // Use actual reCAPTCHA site key (environment variable loading issue)
  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "6LdjTGArAAAAANLe7RUjYe9_LlMvtm1VnUldLDtD";
  
  // Debug environment variables
  console.log("Contact page - VITE_RECAPTCHA_SITE_KEY:", import.meta.env.VITE_RECAPTCHA_SITE_KEY);
  console.log("Contact page - recaptchaSiteKey:", recaptchaSiteKey);

  return (
    <>
      <Helmet>
        <title>Contact Us | Distinkt.co</title>
      </Helmet>
      
      <div className="min-h-screen bg-[#6a8d8d]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24 lg:px-8">
          {/* Header */}
          <div className="mb-16 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-black sm:text-5xl">
              Get in Touch
            </h1>
            <p className="mt-4 text-xl text-black">
              We're here to help with any questions about Distinkt.co
            </p>
          </div>

          <div className="grid grid-cols-1 gap-16 lg:grid-cols-5">
            {/* Contact Information & Multiple Channels */}
            <div className="lg:col-span-2 space-y-8">
              {/* Contact Info Card */}
              <Card className="bg-white border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Multiple Ways to Reach Us</CardTitle>
                  <CardDescription>Choose your preferred contact method</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium mb-3">Direct Contact</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Mail className="w-5 h-5 text-[#6a8d8d]" />
                        <div>
                          <p className="font-medium">Email</p>
                          <a href="mailto:hello@distinkt.co" className="text-[#6a8d8d] hover:underline">
                            hello@distinkt.co
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Phone className="w-5 h-5 text-[#6a8d8d]" />
                        <div>
                          <p className="font-medium">Support</p>
                          <a href="mailto:support@distinkt.co" className="text-[#6a8d8d] hover:underline">
                            support@distinkt.co
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-3">Specialized Teams</h3>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>Sales & Partnerships:</strong>{" "}
                        <a href="mailto:sales@distinkt.co" className="text-[#6a8d8d] hover:underline">
                          sales@distinkt.co
                        </a>
                      </p>
                      <p>
                        <strong>Media Inquiries:</strong>{" "}
                        <a href="mailto:media@distinkt.co" className="text-[#6a8d8d] hover:underline">
                          media@distinkt.co
                        </a>
                      </p>
                      <p>
                        <strong>Legal Questions:</strong>{" "}
                        <a href="mailto:legal@distinkt.co" className="text-[#6a8d8d] hover:underline">
                          legal@distinkt.co
                        </a>
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <p className="text-sm text-gray-600">
                      <strong>Business Hours:</strong> Monday - Friday, 9 AM - 6 PM PST
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      <strong>Response Time:</strong> Within 24 hours for all inquiries
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Tips */}
              <Card className="bg-white border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Get Faster Responses</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-start space-x-2">
                      <Badge variant="outline" className="mt-0.5">Tip</Badge>
                      <span>Include your company name for business inquiries</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <Badge variant="outline" className="mt-0.5">Tip</Badge>
                      <span>Attach relevant files like briefs or portfolios</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <Badge variant="outline" className="mt-0.5">Tip</Badge>
                      <span>Specify your timeline and budget for project inquiries</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Enhanced Multi-Step Form with reCAPTCHA v3 */}
            <div className="lg:col-span-3">
              <GoogleReCaptchaProvider
                reCaptchaKey={recaptchaSiteKey}
                scriptProps={{
                  async: true,
                  defer: true,
                  appendTo: "head",
                  nonce: undefined,
                }}
              >
                <ContactFormWithCaptcha />
              </GoogleReCaptchaProvider>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}