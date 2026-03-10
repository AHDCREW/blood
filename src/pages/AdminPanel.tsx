import { useEffect, useState } from 'react'
import { collection, getDocs, query, where, limit, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/services/firebase'
import Card from '@/components/Card'
import Button from '@/components/Button'
import { Users, Activity, ShieldCheck, UserX, UserCheck, Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

interface UserRow {
  id: string
  name: string
  email: string
  role: string
  isDonor: boolean
  verified: boolean
  blocked: boolean
}

interface RequestRow {
  id: string
  bloodGroup: string
  units: number
  hospitalName: string
  urgency: string
  status: string
  requesterId: string
}

export default function AdminPanel() {
  const [donorsCount, setDonorsCount] = useState(0)
  const [activeRequests, setActiveRequests] = useState<RequestRow[]>([])
  const [hospitals, setHospitals] = useState<UserRow[]>([])
  const [users, setUsers] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [donorsSnap, requestsSnap, usersSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), where('isDonor', '==', true))),
        getDocs(
          query(
            collection(db, 'bloodRequests'),
            where('status', '==', 'active'),
            limit(50)
          )
        ),
        getDocs(query(collection(db, 'users'), limit(100))),
      ])
      setDonorsCount(donorsSnap.size)
      const sorted = [...requestsSnap.docs].sort((a, b) => {
        const tA = (a.data().createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0
        const tB = (b.data().createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0
        return tB - tA
      })
      setActiveRequests(sorted.map((d) => ({ id: d.id, ...d.data() })) as RequestRow[])
      const allUsers = usersSnap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as UserRow[]
      setUsers(allUsers)
      setHospitals(allUsers.filter((u) => u.role === 'hospital'))
      setLoading(false)
    }
    load()
  }, [])

  const verifyHospital = async (uid: string) => {
    await updateDoc(doc(db, 'users', uid), { verified: true, updatedAt: serverTimestamp() })
    setHospitals((prev) =>
      prev.map((h) => (h.id === uid ? { ...h, verified: true } : h))
    )
  }

  const toggleBlock = async (uid: string, blocked: boolean) => {
    await updateDoc(doc(db, 'users', uid), { blocked: !blocked, updatedAt: serverTimestamp() })
    setUsers((prev) =>
      prev.map((u) => (u.id === uid ? { ...u, blocked: !blocked } : u))
    )
    setHospitals((prev) =>
      prev.map((h) => (h.id === uid ? { ...h, blocked: !blocked } : h))
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-primary">
        <Loader2 className="w-10 h-10 animate-spin mb-4" />
        <p className="font-semibold text-lg text-gray-700">Loading Admin Dashboard...</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-8 animate-in fade-in zoom-in-95 duration-500 pb-10">
      <header className="mb-2">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-primary" />
          Admin Control Panel
        </h1>
        <p className="text-gray-500 mt-1">Manage users, hospitals, and monitor active emergency requests.</p>
      </header>

      <div className="grid sm:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-br from-blue-50 to-white flex items-center justify-between p-6 shadow-sm border-blue-100">
          <div>
            <h2 className="text-lg font-semibold text-blue-900 mb-1">Total Registered Donors</h2>
            <p className="text-4xl font-black text-blue-700">{donorsCount}</p>
          </div>
          <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <Users className="w-8 h-8" />
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-white flex items-center justify-between p-6 shadow-sm border-red-100">
          <div>
            <h2 className="text-lg font-semibold text-red-900 mb-1">Total Active SOS Requests</h2>
            <p className="text-4xl font-black text-red-700">{activeRequests.length}</p>
          </div>
          <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center text-red-600">
            <Activity className="w-8 h-8" />
          </div>
        </Card>
      </div>

      <Card className="shadow-sm border-gray-200 overflow-hidden" padding="none">
        <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
          <Activity className="w-5 h-5 text-gray-500" />
          <h2 className="text-lg font-bold text-gray-900">Active SOS Requests (Top 50)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-white border-b border-gray-100 text-gray-500 font-semibold tracking-wider uppercase text-xs">
              <tr>
                <th className="px-6 py-4">Blood Group</th>
                <th className="px-6 py-4">Units</th>
                <th className="px-6 py-4">Hospital</th>
                <th className="px-6 py-4">Urgency</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 bg-white">
              {activeRequests.length > 0 ? (
                activeRequests.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-red-600">{r.bloodGroup}</td>
                    <td className="px-6 py-4 font-medium">{r.units}</td>
                    <td className="px-6 py-4 font-medium">{r.hospitalName}</td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-bold uppercase",
                        r.urgency === 'Critical' ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-800"
                      )}>
                        {r.urgency}
                      </span>
                    </td>
                    <td className="px-6 py-4 capitalize font-semibold">{r.status}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">No active requests currently.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <Card className="shadow-sm border-gray-200 overflow-hidden" padding="none">
          <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-gray-500" />
            <h2 className="text-lg font-bold text-gray-900">Verify Hospitals</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap bg-white">
              <thead className="bg-white border-b border-gray-100 text-gray-500 font-semibold tracking-wider uppercase text-xs">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Verified</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {hospitals.length > 0 ? (
                  hospitals.map((h) => (
                    <tr key={h.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-gray-900">{h.name}<br /><span className="text-xs text-gray-500 font-normal">{h.email}</span></td>
                      <td className="px-6 py-4">
                        {h.verified ? (
                          <span className="inline-flex items-center gap-1 text-green-700 bg-green-100 font-bold px-2 py-0.5 rounded text-xs"><UserCheck className="w-3 h-3" /> Yes</span>
                        ) : (
                          <span className="inline-flex text-gray-600 bg-gray-100 font-bold px-2 py-0.5 rounded text-xs">No</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {!h.verified && (
                          <Button size="small" onClick={() => verifyHospital(h.id)} className="text-xs">
                            Verify
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-6 py-8 text-center text-gray-500">No hospitals found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="shadow-sm border-gray-200 overflow-hidden" padding="none">
          <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <UserX className="w-5 h-5 text-gray-500" />
            <h2 className="text-lg font-bold text-gray-900">Moderate Users</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap bg-white">
              <thead className="bg-white border-b border-gray-100 text-gray-500 font-semibold tracking-wider uppercase text-xs">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {users.length > 0 ? (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 font-medium text-gray-900">{u.name}<br /><span className="text-xs text-gray-500">{u.email}</span></td>
                      <td className="px-6 py-3 text-xs uppercase font-bold text-gray-500 tracking-wider bg-gray-50 rounded italic">{u.role}</td>
                      <td className="px-6 py-3 text-center">
                        {u.blocked ? <span className="text-red-600 font-bold text-xs bg-red-100 px-2 py-0.5 rounded">Blocked</span> : <span className="text-green-600 font-bold text-xs bg-green-100 px-2 py-0.5 rounded">Active</span>}
                      </td>
                      <td className="px-6 py-3 text-right">
                        {u.role !== 'admin' && (
                          <Button
                            size="small"
                            variant={u.blocked ? 'secondary' : 'danger'}
                            onClick={() => toggleBlock(u.id, u.blocked)}
                            className="text-xs"
                          >
                            {u.blocked ? 'Unblock' : 'Block'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500">No users found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
