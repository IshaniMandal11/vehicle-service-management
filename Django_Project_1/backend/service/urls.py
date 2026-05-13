from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ComponentViewSet, VehicleViewSet, ServiceOrderViewSet, DashboardView, RevenueView

router = DefaultRouter()
router.register('components', ComponentViewSet, basename='component')
router.register('vehicles', VehicleViewSet, basename='vehicle')
router.register('service-orders', ServiceOrderViewSet, basename='serviceorder')

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
    path('revenue/<str:period>/', RevenueView.as_view(), name='revenue'),
]
