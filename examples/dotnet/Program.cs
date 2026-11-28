using System;
using System.Collections.Generic;
using System.Linq;

var devices = new List<Device>
{
    new("TK-01", 56, 72, "%"),
    new("PT-02", 525, 600, "kPa"),
    new("TT-03", 41, 38, "°C")
};

foreach (Device device in devices)
{
    string state = device.InAlarm() ? "HIGH ALARM" : "NORMAL";
    Console.WriteLine($"{device.Id}: {device.Value} {device.Unit} / {device.Limit} {device.Unit} — {state}");
}

List<Device> alarmList = devices.Where(device => device.InAlarm())
    .OrderBy(device => device.Id)
    .ToList();
Console.WriteLine($"Active alarms: {alarmList.Count}");

record Device(string Id, double Value, double Limit, string Unit)
{
    public bool InAlarm() => Value >= Limit;
}
