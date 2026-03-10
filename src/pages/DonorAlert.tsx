import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getBloodRequest, getDonorsForRequest } from '@/services/firestore'
import { respondToBloodRequest } from '@/services/callable'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/services/firebase'
import Button from '@/components/Button'
import Card from '@/components/Card'
import { Activity, Phone, Mail, MapPin, CheckCircle, XCircle, Clock, Heart, Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

interface RequestData {
  bloodGroup: string
  units: number
  hospitalName: string
  urgency: string
  requesterId: string
  status: string
}

interface DonorResponseRow {
  id: string
  donorId: string
  status: string
}

export default function DonorAlert() {
  const { requestId } = useParams<{ requestId: string }>()
  const { profile } = useAuth()
  const [request, setRequest] = useState<RequestData | null>(null)
  const [responses, setResponses] = useState<DonorResponseRow[]>([])
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState(false)
  const [donorContact, setDonorContact] = useState<{ name: string; phone: string; email: string } | null>(null)
  const [requesterContact, setRequesterContact] = useState<{ name: string; phone: string; email: string } | null>(null)
  const [myResponse, setMyResponse] = useState<'accepted' | 'declined' | null>(null)

  useEffect(() => {
    if (!requestId) {
      setLoading(false)
      return
    }
    let cancelled = false
    Promise.all([getBloodRequest(requestId), getDonorsForRequest(requestId)]).then(
      ([req, res]) => {
        if (cancelled) return
        setRequest(req as RequestData | null)
        setResponses((res || []) as DonorResponseRow[])
        setLoading(false)
      }
    )
    return () => { cancelled = true }
  }, [requestId])

  useEffect(() => {
    if (!profile?.uid || responses.length === 0) return
    const mine = responses.find((r) => r.donorId === profile.uid)
    if (mine) setMyResponse(mine.status as 'accepted' | 'declined')
  }, [responses, profile?.uid])

  useEffect(() => {
    if (!request || !profile?.uid) return
    const isRequester = profile.uid === request.requesterId
    if (isRequester) {
      const accepted = responses.find((r) => r.status === 'accepted')
      if (accepted) {
        getDoc(doc(db, 'users', accepted.donorId)).then((snap) => {
          if (snap.exists()) {
            const d = snap.data()
            setDonorContact({ name: d.name ?? '', phone: d.phone ?? '', email: d.email ?? '' })
          }
        })
      }
    }
  }, [request, responses, profile?.uid])

  const handleRespond = async (accept: boolean) => {
    if (!requestId || responding) return
    setResponding(true)
    try {
      await respondToBloodRequest(requestId, accept)
      setMyResponse(accept ? 'accepted' : 'declined')
      if (accept && request?.requesterId) {
        const requesterSnap = await getDoc(doc(db, 'users', request.requesterId))
        if (requesterSnap.exists()) {
          const d = requesterSnap.data()
          setRequesterContact({ name: d.name ?? '', phone: d.phone ?? '', email: d.email ?? '' })
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      setResponding(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-primary">
        <Loader2 className="w-10 h-10 animate-spin mb-4 text-primary" />
        <p className="font-semibold text-lg text-gray-700">Loading Request Details...</p>
      </div>
    )
  }

  if (!requestId || !request) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <XCircle className="w-16 h-16 text-gray-400 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">Request not found</h2>
        <Link to="/dashboard" className="mt-4 text-primary font-medium hover:underline">Return Dashboard</Link>
      </div>
    )
  }

  const isRequester = profile?.uid === request.requesterId
  const canRespond = profile?.isDonor && !isRequester && !myResponse
  const isCritical = request.urgency === 'Critical'

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6 animate-in slide-in-from-bottom-4 duration-500">
      <header className="mb-2">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          {isRequester ? 'Your Request Details' : 'Emergency Blood Request'}
        </h1>
        <p className="text-gray-500 mt-2">
          {isRequester ? 'Track status and view donor responses.' : 'Someone nearby needs your help immediately.'}
        </p>
      </header>

      <Card padding="none" className={cn("overflow-hidden mb-4 border-t-4", isCritical ? "border-t-red-600" : "border-t-primary")}>
        <div className="p-6 sm:p-8 bg-white flex flex-col md:flex-row gap-8 justify-between">
          <div className="flex-1 space-y-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className={cn("flex flex-col items-center justify-center w-20 h-20 rounded-2xl shadow-inner border-2",
                isCritical ? "bg-red-50 border-red-200 text-red-700" : "bg-red-50/50 border-primary/20 text-primary")}>
                <span className="text-3xl font-black">{request.bloodGroup}</span>
              </div>
              <div>
                <span className={cn(
                  "inline-flex tracking-wider text-xs font-bold px-3 py-1 rounded-full uppercase mb-2",
                  isCritical ? "bg-red-600 text-white" : "bg-orange-100 text-orange-800"
                )}>
                  {request.urgency} Priority
                </span>
                <h2 className="text-2xl font-bold text-gray-900">{request.units} Units Required</h2>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-gray-100">
              <div className="flex items-start gap-4 text-gray-700">
                <Activity className="w-6 h-6 shrink-0 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Hospital / Facility</p>
                  <p className="text-lg font-medium">{request.hospitalName}</p>
                </div>
              </div>
              <div className="flex items-start gap-4 text-gray-700">
                <Clock className="w-6 h-6 shrink-0 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Status</p>
                  <p className="text-lg font-medium capitalize flex items-center gap-2">
                    {request.status === 'pending' && <span className="w-2.5 h-2.5 bg-yellow-400 rounded-full animate-pulse" />}
                    {request.status}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="md:w-64 shrink-0 flex flex-col gap-4">
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 h-full flex flex-col justify-center">
              <div className="flex items-center gap-3 text-gray-700 mb-2">
                <MapPin className="w-5 h-5 text-gray-400" />
                <span className="font-semibold">Location</span>
              </div>
              <p className="text-sm text-gray-500 mb-4">View hospital and nearby donors.</p>
              <Link to={`/map/${requestId}`} className="mt-auto">
                <Button variant="secondary" fullWidth className="bg-white">
                  Open Map View
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {canRespond && (
          <div className="bg-red-50 border-t border-red-100 p-6 sm:p-8">
            <h3 className="text-lg font-bold text-gray-900 mb-4 text-center">Can you donate to this request?</h3>
            <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
              <Button
                variant="primary"
                size="large"
                className="flex-1 text-lg shadow-red-500/20"
                onClick={() => handleRespond(true)}
                isLoading={responding}
              >
                Yes, I can donate
              </Button>
              <Button
                variant="secondary"
                size="large"
                className="flex-1 text-lg"
                onClick={() => handleRespond(false)}
                disabled={responding}
              >
                Not this time
              </Button>
            </div>
          </div>
        )}

        {myResponse && (
          <div className={cn(
            "p-6 flex items-center justify-center gap-3 font-semibold text-lg border-t",
            myResponse === 'accepted' ? "bg-green-50 text-green-800 border-green-100" : "bg-gray-50 text-gray-600 border-gray-200"
          )}>
            {myResponse === 'accepted' ? <CheckCircle className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
            You have {myResponse} this request.
          </div>
        )}
      </Card>

      {(donorContact || requesterContact) && (
        <Card className="border-green-200 shadow-sm relative overflow-hidden bg-green-50/30">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-green-500"></div>
          <div className="pl-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Heart className="w-6 h-6 text-green-500 fill-green-500" />
              {donorContact ? 'Donor Contact Information' : 'Requester Contact Information'}
            </h3>
            <div className="grid sm:grid-cols-2 gap-6 bg-white rounded-xl p-5 border border-green-100 shadow-sm">
              <div className="space-y-1 text-base">
                <p className="text-sm font-semibold text-gray-500 uppercase">Name</p>
                <p className="font-bold text-gray-900 text-lg">{(donorContact || requesterContact)?.name}</p>
              </div>
              <div className="space-y-3">
                <a href={`tel:${(donorContact || requesterContact)?.phone}`} className="flex items-center gap-3 text-primary hover:underline group">
                  <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                    <Phone className="w-5 h-5" />
                  </div>
                  <span className="font-semibold">{(donorContact || requesterContact)?.phone}</span>
                </a>
                <a href={`mailto:${(donorContact || requesterContact)?.email}`} className="flex items-center gap-3 text-primary hover:underline group">
                  <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                    <Mail className="w-5 h-5" />
                  </div>
                  <span className="font-semibold break-all">{(donorContact || requesterContact)?.email}</span>
                </a>
              </div>
            </div>
            <p className="mt-4 text-sm text-green-700 font-medium">
              Please contact them immediately to coordinate the donation process.
            </p>
          </div>
        </Card>
      )}
    </div>
  )
}
