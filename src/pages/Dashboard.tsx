import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { subscribeToActiveRequest, subscribeToRequestHistory } from '@/services/firestore'
import AvailabilityToggle from '@/components/AvailabilityToggle'
import Button from '@/components/Button'
import Card from '@/components/Card'
import { Clock, Activity, AlertCircle, CheckCircle2 } from 'lucide-react'
import { cn } from '@/utils/cn'

interface RequestRow {
  id: string
  data: () => {
    bloodGroup?: string
    units?: number
    hospitalName?: string
    urgency?: string
    status?: string
    createdAt?: { seconds: number }
  }
}

export default function Dashboard() {
  const { profile, refreshProfile } = useAuth()
  const [activeRequest, setActiveRequest] = useState<RequestRow | null>(null)
  const [history, setHistory] = useState<RequestRow[]>([])
  const [availabilityUpdating, setAvailabilityUpdating] = useState(false)

  useEffect(() => {
    if (!profile?.uid) return
    const unsubActive = subscribeToActiveRequest(profile.uid, (doc) => {
      setActiveRequest(doc as RequestRow | null)
    })
    const unsubHistory = subscribeToRequestHistory(profile.uid, setHistory)
    return () => {
      unsubActive()
      unsubHistory()
    }
  }, [profile?.uid])

  const handleToggleAvailability = async (isAvailable: boolean) => {
    if (!profile?.uid) return
    setAvailabilityUpdating(true)
    try {
      const { doc, updateDoc } = await import('firebase/firestore')
      const { db } = await import('@/services/firebase')
      await updateDoc(doc(db, 'users', profile.uid), { isAvailable })
      await refreshProfile()
    } catch (e) {
      console.error('Failed to update availability', e)
    } finally {
      setAvailabilityUpdating(false)
    }
  }

  const name = profile?.name?.trim() || 'there'

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto">
      <header className="mb-2">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Hello, {name}</h1>
        <p className="text-gray-500 mt-1 flex items-center gap-2">
          Welcome to your Blood SOS dashboard.
        </p>
      </header>

      {profile?.isDonor && (
        <AvailabilityToggle
          isAvailable={profile.isAvailable || false}
          onToggle={handleToggleAvailability}
          disabled={availabilityUpdating}
        />
      )}

      <Card padding="large" className="bg-red-50/50 border-red-100 flex flex-col items-center justify-center text-center p-8 sm:p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-red-100/40 to-transparent pointer-events-none" />
        <div className="bg-red-100 text-primary p-4 rounded-full mb-6 shadow-sm relative z-10">
          <Activity className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2 relative z-10">Need blood urgently?</h2>
        <p className="text-gray-600 mb-8 max-w-md relative z-10">
          Create an SOS request to immediately alert matched donors within your 5km radius.
        </p>
        <Link to="/request-blood" className="w-full sm:w-auto relative z-10">
          <Button variant="primary" size="large" className="w-full sm:w-auto px-12 animate-sos-pulse shadow-red-500/30">
            SOS Request Blood
          </Button>
        </Link>
      </Card>

      {activeRequest && (
        <Card className="border-red-200 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500"></div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pl-6">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2 text-gray-900 mb-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                Active Request
              </h2>
              <ActiveRequestSummary request={activeRequest} />
            </div>
            <Link to={`/alert/${activeRequest.id}`}>
              <Button variant="secondary" size="small">
                View details
              </Button>
            </Link>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex items-center gap-2 mb-6">
          <Clock className="w-5 h-5 text-gray-400" />
          <h2 className="text-lg font-bold text-gray-900">Request history</h2>
        </div>

        {history.length === 0 ? (
          <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <p>No past requests found.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {history.map((r) => {
              const d = r.data()
              const isFulfilled = d.status === 'fulfilled' || d.status === 'completed';
              return (
                <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <Link to={`/alert/${r.id}`} className="group flex items-center justify-between gap-4 p-3 -mx-3 rounded-xl hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm",
                        isFulfilled ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      )}>
                        {d.bloodGroup}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 group-hover:text-primary transition-colors">
                          {d.hospitalName}
                        </p>
                        <p className="text-sm text-gray-500 mt-0.5">
                          <span className="font-medium text-gray-700">{d.units} units</span> • {d.status}
                        </p>
                      </div>
                    </div>
                    {isFulfilled ? <CheckCircle2 className="w-6 h-6 text-green-500" /> : <Clock className="w-5 h-5 text-gray-300" />}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}

function ActiveRequestSummary({ request }: { request: RequestRow }) {
  const d = request.data()
  return (
    <div className="text-sm flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="font-bold text-red-800 bg-red-100 px-2.5 py-1 rounded-md">{d.bloodGroup}</span>
      <span className="font-medium text-gray-700">{d.units} units</span>
      <span className="text-gray-500 border-l border-gray-300 pl-3">{d.hospitalName}</span>
      <span className={cn(
        "uppercase tracking-wider text-[10px] font-bold px-2 py-0.5 rounded-full ml-auto sm:ml-0",
        d.urgency === 'Critical' ? "bg-red-600 text-white" : "bg-orange-100 text-orange-800"
      )}>
        {d.urgency}
      </span>
    </div>
  )
}
