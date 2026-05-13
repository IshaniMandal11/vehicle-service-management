import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import ComponentList from './pages/components/ComponentList'
import ComponentForm from './pages/components/ComponentForm'
import VehicleList from './pages/vehicles/VehicleList'
import VehicleForm from './pages/vehicles/VehicleForm'
import ServiceOrderList from './pages/service-orders/ServiceOrderList'
import ServiceOrderDetail from './pages/service-orders/ServiceOrderDetail'
import ServiceOrderForm from './pages/service-orders/ServiceOrderForm'
import RevenueCharts from './pages/revenue/RevenueCharts'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="components" element={<ComponentList />} />
          <Route path="components/new" element={<ComponentForm />} />
          <Route path="components/:id/edit" element={<ComponentForm />} />
          <Route path="vehicles" element={<VehicleList />} />
          <Route path="vehicles/new" element={<VehicleForm />} />
          <Route path="vehicles/:id/edit" element={<VehicleForm />} />
          <Route path="service-orders" element={<ServiceOrderList />} />
          <Route path="service-orders/new" element={<ServiceOrderForm />} />
          <Route path="service-orders/:id" element={<ServiceOrderDetail />} />
          <Route path="revenue" element={<RevenueCharts />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
