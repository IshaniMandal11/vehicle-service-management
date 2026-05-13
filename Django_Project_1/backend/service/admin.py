from django.contrib import admin
from .models import Component, Vehicle, ServiceOrder, ServiceOrderItem


@admin.register(Component)
class ComponentAdmin(admin.ModelAdmin):
    list_display = ['name', 'component_type', 'price', 'created_at']
    list_filter = ['component_type']
    search_fields = ['name', 'description']


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ['license_plate', 'make', 'model', 'year', 'owner_name', 'owner_phone']
    search_fields = ['license_plate', 'make', 'model', 'owner_name']


class ServiceOrderItemInline(admin.TabularInline):
    model = ServiceOrderItem
    extra = 0
    readonly_fields = ['price_at_time']


@admin.register(ServiceOrder)
class ServiceOrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'vehicle', 'status', 'labor_cost', 'created_at', 'paid_at']
    list_filter = ['status']
    search_fields = ['vehicle__license_plate', 'issue_description']
    readonly_fields = ['completed_at', 'paid_at']
    inlines = [ServiceOrderItemInline]


@admin.register(ServiceOrderItem)
class ServiceOrderItemAdmin(admin.ModelAdmin):
    list_display = ['service_order', 'component', 'quantity', 'price_at_time']
    readonly_fields = ['price_at_time']
