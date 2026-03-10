import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createOrUpdateUserProfile } from '@/services/firestore'
import { getFCMToken } from '@/services/firebase'
import { BLOOD_GROUPS } from '@/types'
import Button from '@/components/Button'
import Card from '@/components/Card'
import Input from '@/components/Input'
import { User, MapPin, Heart, Bell, Activity } from 'lucide-react'
import { cn } from '@/utils/cn'

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [isDonor, setIsDonor] = useState(false)
  const [isAvailable, setIsAvailable] = useState(false)
  const [smsEnabled, setSmsEnabled] = useState(false)
  const [lat, setLat] = useState<number | ''>('')
  const [lng, setLng] = useState<number | ''>('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [locationLoading, setLocationLoading] = useState(false)

  useEffect(() => {
    if (profile) {
      setName(profile.name ?? '')
      setPhone(profile.phone ?? '')
      setBloodGroup(profile.bloodGroup ?? '')
      setIsDonor(profile.isDonor ?? false)
      setIsAvailable(profile.isAvailable ?? false)
      setSmsEnabled(profile.smsEnabled ?? false)
      const loc = profile.location
      if (loc && 'latitude' in loc && 'longitude' in loc) {
        setLat((loc as { latitude: number }).latitude)
        setLng((loc as { longitude: number }).longitude)
      } else {
        setLat('')
        setLng('')
      }
    }
  }, [profile])

  const getLocation = () => {
    if (!navigator.geolocation) {
      setMessage('Geolocation not supported by your browser.')
      return
    }
    setLocationLoading(true)
    setMessage('')
    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 60000,
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude)
        setLng(pos.coords.longitude)
        setMessage('Location updated successfully.')
        setLocationLoading(false)
      },
      (err: GeolocationPositionError) => {
        setLocationLoading(false)
        if (err.code === err.PERMISSION_DENIED) {
          setMessage('Location denied. Allow location access in your browser or device settings.')
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setMessage('Location unavailable. Check that location services are on and try again.')
        } else if (err.code === err.TIMEOUT) {
          setMessage('Location request timed out. Please try again.')
        } else {
          setMessage('Could not get your location. Please check browser permissions and try again.')
        }
      },
      options
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    setMessage('')
    try {
      const location =
        typeof lat === 'number' && typeof lng === 'number'
          ? { latitude: lat, longitude: lng }
          : null
      await createOrUpdateUserProfile(user.uid, {
        name: name.trim(),
        email: profile?.email ?? user.email ?? '',
        phone: phone.trim(),
        bloodGroup: bloodGroup || '',
        location,
        isDonor,
        isAvailable,
        smsEnabled,
      })
      const token = await getFCMToken()
      if (token) {
        await createOrUpdateUserProfile(user.uid, { fcmToken: token })
      }
      await refreshProfile()
      setMessage('Profile saved successfully.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Profile save failed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto w-full flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-500">
      <header className="mb-2">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
          <User className="w-8 h-8 text-primary" />
          Profile Settings
        </h1>
        <p className="text-gray-500 mt-1">Manage your account details and notification preferences.</p>
      </header>

      <Card padding="large" className="shadow-lg border-gray-100 overflow-visible bg-white">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {message && (
            <div className={cn(
              "p-4 rounded-xl flex items-start gap-3 shadow-sm",
              message.toLowerCase().includes('failed') || message.toLowerCase().includes('could not')
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-green-50 text-green-800 border border-green-200"
            )} role="status">
              <Activity className={cn("w-5 h-5 shrink-0 mt-0.5",
                message.toLowerCase().includes('failed') || message.toLowerCase().includes('could not')
                  ? "text-red-500" : "text-green-600")}
              />
              <p className="text-sm font-medium">{message}</p>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-5">
            <Input
              id="profile-name"
              label="Full Name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              fullWidth
            />
            <Input
              id="profile-phone"
              label="Phone Number"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              fullWidth
            />
          </div>

          <div className="flex flex-col gap-1.5 relative mt-3 shadow-sm">
            <label htmlFor="profile-blood" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-red-600 text-xs font-bold">B</span>
              Blood Group
            </label>
            <select
              id="profile-blood"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="flex h-12 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-base font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
            >
              <option value="" disabled>Select Blood Group</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-4 mt-6">
            <h3 className="text-lg font-bold tracking-tight text-gray-900 border-b border-gray-100 pb-2">Donation Preferences</h3>

            <label className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors cursor-pointer group select-none">
              <input
                type="checkbox"
                checked={isDonor}
                onChange={(e) => setIsDonor(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
              />
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-red-500 fill-red-500" /> Register as a Donor
                </span>
                <span className="text-sm text-gray-500">Allow your profile to be considered for emergency alerts and help save lives.</span>
              </div>
            </label>

            <label className={cn(
              "flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors cursor-pointer group select-none",
              !isDonor && "opacity-50 pointer-events-none"
            )}>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                disabled={!isDonor}
                className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary accent-primary disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900">Available to Donate Currently</span>
                <span className="text-sm text-gray-500">Toggle this off if you recently donated or cannot donate at the moment.</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors cursor-pointer group select-none">
              <input
                type="checkbox"
                checked={smsEnabled}
                onChange={(e) => setSmsEnabled(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
              />
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-500 fill-blue-500" /> Enable SMS Alerts
                </span>
                <span className="text-sm text-gray-500">Receive an SMS notification when an emergency request matches you.</span>
              </div>
            </label>
          </div>

          <div className="flex flex-col gap-4 mt-6">
            <h3 className="text-lg font-bold tracking-tight text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-gray-400" /> Primary Location
            </h3>
            <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-start">
              <Input
                type="number"
                step="any"
                placeholder="Latitude"
                value={lat === '' ? '' : String(lat)}
                onChange={(e) => {
                  const v = e.target.value
                  setLat(v === '' ? '' : parseFloat(v) || '')
                }}
                className="text-sm shadow-sm"
              />
              <Input
                type="number"
                step="any"
                placeholder="Longitude"
                value={lng === '' ? '' : String(lng)}
                onChange={(e) => {
                  const v = e.target.value
                  setLng(v === '' ? '' : parseFloat(v) || '')
                }}
                className="text-sm shadow-sm"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={getLocation}
                disabled={locationLoading}
                isLoading={locationLoading}
                className="h-12 border-gray-300 shadow-sm"
                size="small"
              >
                {locationLoading ? 'Getting…' : 'Get Location'}
              </Button>
            </div>
            <p className="text-xs text-gray-500 italic px-1">Location is required to match you with SOS alerts within an exact 5km radius.</p>
          </div>

          <div className="pt-4 border-t border-gray-100 mt-2">
            <Button type="submit" variant="primary" size="large" fullWidth disabled={saving} isLoading={saving} className="text-lg shadow-lg shadow-primary/20 active:scale-[0.98]">
              {saving ? 'Saving Profile...' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
