import { createClient } from "@supabase/supabase-js";

// The SDK needs the base project URL (it appends /rest/v1 itself).
const SUPABASE_URL = "https://rncmuentvfdmeetzouoa.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJuY211ZW50dmZkbWVldHpvdW9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA5MjQ4NTksImV4cCI6MjA5NjUwMDg1OX0.gVS2WWj6_7DXvKEt0PXiPl3Pi0VNJltueF0FYRAMszQ";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
