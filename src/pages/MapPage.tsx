import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { getBloodRequest } from '@/services/firestore'
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore'
import { db } from '@/services/firebase'
import { useAuth } from '@/contexts/AuthContext'
import Card from '@/components/Card'
import { Map, ArrowLeft, Loader2, Info } from 'lucide-react'
import 'leaflet/dist/leaflet.css'

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629]
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const redIcon = new L.DivIcon({
  className: 'custom-marker',
  html: '<span class="marker-pin marker-red"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 24],
})

const blueIcon = new L.DivIcon({
  className: 'custom-marker',
  html: '<span class="marker-pin marker-blue"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 24],
})

const currentLocationIcon = new L.DivIcon({
  className: 'custom-marker',
  html: '<span class="marker-pin marker-current"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
})

function MapCenter({ center }: { center: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, map.getZoom())
  }, [map, center])
  return null
}

export default function MapPage() {
  const { requestId } = useParams<{ requestId?: string }>()
  const { profile } = useAuth()
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER)
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)
  const [requestLocation, setRequestLocation] = useState<[number, number] | null>(null)
  const [donorMarkers, setDonorMarkers] = useState<Array<{ id: string; lat: number; lng: number }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!requestId) {
      const profileLoc = profile?.location
      const profileCoords: [number, number] | null =
        profileLoc && typeof (profileLoc as { latitude?: number }).latitude === 'number'
          ? [(profileLoc as { latitude: number }).latitude, (profileLoc as { longitude: number }).longitude]
          : null

      if (navigator.geolocation) {
        const options: PositionOptions = {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude]
            setCenter(coords)
            setUserLocation(coords)
            setLoading(false)
          },
          () => {
            if (profileCoords) {
              setCenter(profileCoords)
              setUserLocation(profileCoords)
            }
            setLoading(false)
          },
          options
        )
      } else {
        if (profileCoords) {
          setCenter(profileCoords)
          setUserLocation(profileCoords)
        }
        setLoading(false)
      }
      return
    }
    getBloodRequest(requestId).then((req) => {
      if (!req) {
        setLoading(false)
        return
      }
      const loc = (req as { location?: { latitude: number; longitude: number } }).location
      if (loc?.latitude != null && loc?.longitude != null) {
        const c: [number, number] = [loc.latitude, loc.longitude]
        setCenter(c)
        setRequestLocation(c)
      }
      setLoading(false)
    })
  }, [requestId, profile?.location])

  useEffect(() => {
    if (!requestId) return
    const q = query(
      collection(db, 'bloodRequests', requestId, 'donorResponses'),
      where('status', '==', 'accepted')
    )
    getDocs(q).then(async (snap) => {
      const donorIds = snap.docs.map((d) => d.data().donorId).filter(Boolean) as string[]
      const markers: Array<{ id: string; lat: number; lng: number }> = []
      for (const id of donorIds) {
        const userSnap = await getDoc(doc(db, 'users', id))
        const loc = userSnap.data()?.location
        if (loc?.latitude != null && loc?.longitude != null) {
          const jitter = 0.008
          markers.push({
            id,
            lat: loc.latitude + (Math.random() - 0.5) * jitter,
            lng: loc.longitude + (Math.random() - 0.5) * jitter,
          })
        }
      }
      setDonorMarkers(markers)
    })
  }, [requestId])

  if (loading && requestId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <p className="font-semibold text-lg text-gray-700">Loading Map View...</p>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-6 animate-in fade-in duration-500">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
            <Map className="w-8 h-8 text-primary" />
            Live Map View
          </h1>
          <p className="text-gray-500 mt-1">
            {requestId ? 'Showing hospital location and proximate matching donors.' : 'Overview of current location.'}
          </p>
        </div>
        {requestId && (
          <Link to={`/alert/${requestId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-primary transition-colors bg-white px-4 py-2 border border-gray-200 rounded-xl shadow-sm hover:shadow self-start sm:self-auto">
            <ArrowLeft className="w-4 h-4" />
            Back to Request
          </Link>
        )}
      </header>

      <Card padding="none" className="overflow-hidden shadow-md border-gray-200 bg-white p-1">
        <div className="w-full h-[500px] rounded-2xl overflow-hidden">
          <MapContainer
            center={center}
            zoom={13}
            scrollWheelZoom
            className="map-container"
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution={OSM_ATTRIBUTION}
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapCenter center={center} />
            {userLocation && (
              <Marker position={userLocation} icon={currentLocationIcon}>
                <Popup>
                  <strong className="text-gray-900 block mb-1">You are here</strong>
                  <p className="text-sm text-gray-600">Your current or saved location</p>
                </Popup>
              </Marker>
            )}
            {requestLocation && (
              <Marker position={requestLocation} icon={redIcon}>
                <Popup>
                  <strong className="text-gray-900 block mb-1">Target Location</strong>
                  <p className="text-sm text-gray-600">Hospital/Request Facility</p>
                </Popup>
              </Marker>
            )}
            {donorMarkers.map((m) => (
              <Marker key={m.id} position={[m.lat, m.lng]} icon={blueIcon}>
                <Popup>Donor (approximate location)</Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </Card>

      <div className="flex items-start gap-3 bg-blue-50/50 border border-blue-100 p-4 rounded-xl">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <p className="text-sm text-blue-800 leading-relaxed">
          <strong className="font-semibold block mb-0.5">Privacy Notice</strong>
          For privacy and security, donor positions are shown at an approximate randomized offset rather than their exact location. Map tiles &copy; OpenStreetMap contributors.
        </p>
      </div>

      <style>{`
        .map-container { min-height: 500px; }
        .leaflet-container { font-family: inherit; }
        .custom-marker { background: none; border: none; }
        .marker-pin { width: 24px; height: 24px; border-radius: 50% 50% 50% 0; display: block; position: absolute; left: 50%; top: 0; transform: translate(-50%, -100%); }
        .marker-red { background: #B71C1C; }
        .marker-blue { background: #1a237e; }
        .marker-current { background: #2e7d32; box-shadow: 0 0 0 3px rgba(46,125,50,0.3); }
      `}</style>
    </div>
  )
}
