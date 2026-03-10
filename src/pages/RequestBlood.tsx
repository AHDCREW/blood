import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { createBloodRequest } from '@/services/callable'
import { BLOOD_GROUPS } from '@/types'
import Button from '@/components/Button'
import Card from '@/components/Card'
import Input from '@/components/Input'
import { AlertCircle, Activity, Building, Droplet } from 'lucide-react'
import { cn } from '@/utils/cn'

const URGENCY_LEVELS = ['Normal', 'Urgent', 'Critical'] as const

export default function RequestBlood() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [bloodGroup, setBloodGroup] = useState('')
  const [units, setUnits] = useState(1)
  const [hospitalName, setHospitalName] = useState('')
  const [urgency, setUrgency] = useState<'Normal' | 'Urgent' | 'Critical'>('Normal')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!bloodGroup || !hospitalName.trim()) {
      setError('Please fill blood group and hospital name.')
      return
    }
    setLoading(true)
    try {
      const lat = profile?.location?.latitude ?? undefined
      const lng = profile?.location?.longitude ?? undefined
      const { requestId } = await createBloodRequest({
        bloodGroup,
        units: Math.max(1, Math.min(50, units)),
        hospitalName: hospitalName.trim(),
        urgency,
        latitude: lat,
        longitude: lng,
      })
      navigate(`/alert/${requestId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="text-center mb-4">
        <div className="inline-flex items-center justify-center p-3 bg-red-100 text-primary rounded-2xl mb-4 shadow-sm">
          <Activity className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">SOS Blood Request</h1>
        <p className="text-gray-500 mt-2 max-w-sm mx-auto">
          Create an emergency request to alert nearby donors instantly.
        </p>
      </div>

      <Card padding="large" className="shadow-lg border-red-100/50 bg-white/90 backdrop-blur">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200 flex items-start gap-3 shadow-inner" role="alert">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <div className="flex flex-col gap-1.5 relative">
            <label htmlFor="blood-group" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Droplet className="w-4 h-4 text-primary" />
              Blood Group Needed
            </label>
            <select
              id="blood-group"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="flex h-12 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-base font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
              required
            >
              <option value="" disabled>Select Blood Group</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          <Input
            id="units"
            label="Number of Units"
            type="number"
            min={1}
            max={50}
            value={units}
            onChange={(e) => setUnits(parseInt(e.target.value, 10) || 1)}
            required
            fullWidth
            className="shadow-sm"
          />

          <div className="flex flex-col gap-1.5 relative">
            <label htmlFor="hospital" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Building className="w-4 h-4 text-gray-500" />
              Hospital Name
            </label>
            <input
              id="hospital"
              type="text"
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              placeholder="e.g. City General Hospital"
              className="flex h-12 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-base font-medium text-gray-900 placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
              required
            />
          </div>

          <div className="flex flex-col gap-2 mt-2">
            <label htmlFor="urgency" className="text-sm font-semibold text-gray-700">
              Urgency Level
            </label>
            <div className="grid grid-cols-3 gap-3">
              {URGENCY_LEVELS.map((u) => {
                const isSelected = urgency === u;
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUrgency(u)}
                    className={cn(
                      "flex flex-col items-center justify-center py-3.5 px-2 rounded-xl transition-all font-bold text-sm",
                      isSelected
                        ? u === 'Critical' ? "border-2 border-red-500 bg-red-50 text-red-700 shadow-sm" : "border-2 border-primary bg-red-50/40 text-primary shadow-sm"
                        : "border-2 border-transparent bg-gray-50 text-gray-500 hover:bg-gray-100"
                    )}
                  >
                    <span>{u}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <Button
            type="submit"
            variant={urgency === 'Critical' ? 'danger' : 'primary'}
            size="large"
            className="mt-4 text-lg shadow-red-500/25 animate-sos-pulse py-4 active:scale-[0.98]"
            fullWidth
            isLoading={loading}
          >
            {loading ? 'Submitting...' : 'Submit SOS Request'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
