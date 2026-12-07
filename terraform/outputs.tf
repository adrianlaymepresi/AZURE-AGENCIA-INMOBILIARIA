output "ip_publica" {
  value = azurerm_public_ip.web["publica"].ip_address
}
output "ip_admin" {
  value = azurerm_public_ip.web["admin"].ip_address
}
output "dns_publica" {
  value = azurerm_public_ip.web["publica"].fqdn
}
output "dns_admin" {
  value = azurerm_public_ip.web["admin"].fqdn
}
output "ip_privada_secundaria" {
  value = cidrhost(var.subnet_cidr, 5)
}
output "prefijo_subred" {
  value = tonumber(split("/", var.subnet_cidr)[1])
}
