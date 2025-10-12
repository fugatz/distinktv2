import { Container } from "@/components/ui/container";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Sparkles, Calendar, MessageSquare } from "lucide-react";
import { Helmet } from "react-helmet";

export default function TeamDashboard() {
  return (
    <>
      <Helmet>
        <title>Teams - Coming Soon | Distinkt</title>
      </Helmet>
      
      <Container className="py-12">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-6">
              <Users className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-4xl font-bold mb-4">Teams</h1>
            <p className="text-xl text-muted-foreground">
              Collaborate seamlessly with your creative team
            </p>
          </div>

          <Card className="mb-8 border-2">
            <CardHeader className="text-center">
              <div className="inline-flex items-center justify-center mx-auto mb-4">
                <Sparkles className="h-6 w-6 text-primary mr-2" />
                <CardTitle className="text-2xl">Coming Soon</CardTitle>
              </div>
              <CardDescription className="text-base">
                We're building something special to help you work better together
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-start space-x-3 p-4 rounded-lg bg-muted/50">
                    <Users className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold mb-1">Team Management</h3>
                      <p className="text-sm text-muted-foreground">
                        Invite collaborators, assign roles, and manage permissions
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-4 rounded-lg bg-muted/50">
                    <Calendar className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold mb-1">Shared Projects</h3>
                      <p className="text-sm text-muted-foreground">
                        Collaborate on projects and track progress together
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-4 rounded-lg bg-muted/50">
                    <MessageSquare className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold mb-1">Team Communication</h3>
                      <p className="text-sm text-muted-foreground">
                        Discuss projects, share feedback, and stay in sync
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-4 rounded-lg bg-muted/50">
                    <Sparkles className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold mb-1">And Much More</h3>
                      <p className="text-sm text-muted-foreground">
                        Advanced tools to streamline your creative workflow
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t text-center">
                  <p className="text-sm text-muted-foreground">
                    This feature is under active development. Stay tuned for updates!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  );
}
