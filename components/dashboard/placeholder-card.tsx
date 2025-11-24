import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type LucideIcon, Info } from "lucide-react"

interface PlaceholderCardProps {
  title: string
  message: string
  icon: LucideIcon
}

export function PlaceholderCard({ title, message, icon: Icon }: PlaceholderCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center text-center h-48">
        <Icon className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  )
}

// Default props for Next.js
PlaceholderCard.defaultProps = {
  title: "Placeholder",
  message: "No data available.",
  icon: Info,
}
