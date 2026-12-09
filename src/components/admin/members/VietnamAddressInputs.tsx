'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Loader2, Search, X } from 'lucide-react';

const VIETNAM_PROVINCES = [
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Đà Nẵng',
  'Hải Phòng',
  'Cần Thơ',
  'An Giang',
  'Bà Rịa - Vũng Tàu',
  'Bắc Giang',
  'Bắc Kạn',
  'Bạc Liêu',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Định',
  'Bình Dương',
  'Bình Phước',
  'Bình Thuận',
  'Cà Mau',
  'Cao Bằng',
  'Đắk Lắk',
  'Đắk Nông',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Giang',
  'Hà Nam',
  'Hà Tĩnh',
  'Hải Dương',
  'Hậu Giang',
  'Hòa Bình',
  'Hưng Yên',
  'Khánh Hòa',
  'Kiên Giang',
  'Kon Tum',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Bình',
  'Ninh Thuận',
  'Phú Thọ',
  'Phú Yên',
  'Quảng Bình',
  'Quảng Nam',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Thừa Thiên Huế',
  'Tiền Giang',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
];

interface ApiProvince {
  code: number;
  name: string;
}

interface ApiWard {
  code: number;
  name: string;
}

interface ApiDistrict {
  code: number;
  name: string;
  wards?: ApiWard[];
}

interface ApiProvinceDetail extends ApiProvince {
  districts?: ApiDistrict[];
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

function normalizeProvinceKey(name: string): string {
  return normalizeSearchText(name)
    .replace(/^(thanh pho |tp\.?\s*|tinh )/, '')
    .trim();
}

async function fetchProvinces(): Promise<ApiProvince[]> {
  const res = await fetch('https://provinces.open-api.vn/api/v1/p/');
  if (!res.ok) {
    throw new Error('Không thể tải danh sách tỉnh/thành phố');
  }
  return res.json();
}

async function fetchWardsByProvinceCode(code: number): Promise<string[]> {
  const res = await fetch(`https://provinces.open-api.vn/api/v1/p/${code}?depth=3`);
  if (!res.ok) {
    throw new Error('Không thể tải danh sách phường/xã');
  }
  const data: ApiProvinceDetail = await res.json();
  const districts = data.districts ?? [];

  const nameCounts = new Map<string, number>();
  for (const district of districts) {
    for (const ward of district.wards ?? []) {
      nameCounts.set(ward.name, (nameCounts.get(ward.name) ?? 0) + 1);
    }
  }

  const wardNames: string[] = [];
  for (const district of districts) {
    for (const ward of district.wards ?? []) {
      const isDuplicate = (nameCounts.get(ward.name) ?? 0) > 1;
      wardNames.push(isDuplicate ? `${ward.name} (${district.name})` : ward.name);
    }
  }

  return Array.from(new Set(wardNames)).sort((a, b) => a.localeCompare(b, 'vi'));
}

interface SearchableComboboxProps {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder: string;
  searchPlaceholder?: string;
  isLoading?: boolean;
  emptyMessage?: string;
}

export function SearchableAddressCombobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder = 'Tìm hoặc nhập mới...',
  isLoading = false,
  emptyMessage = 'Không có dữ liệu',
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return options;
    return options.filter((o) => normalizeSearchText(o).includes(q));
  }, [options, query]);

  const visibleOptions = useMemo(() => filtered.slice(0, 120), [filtered]);

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full h-[38px] min-[1680px]:h-[42px] px-3 min-[1680px]:px-3.5 py-1.5 min-[1680px]:py-2 bg-slate-50 border border-slate-200 rounded-[8px] flex items-center justify-between gap-2 text-left text-[13px] min-[1680px]:text-[14px] hover:border-[#CBD5E1] focus:bg-white focus:border-[#064343] focus:ring-1 focus:ring-[#064343] transition-colors cursor-pointer"
      >
        <span className={value ? 'text-[#202939] truncate' : 'text-[#697586] truncate'}>
          {value || placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {value && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 text-[#94A3B8] hover:text-[#202939]"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-5 h-5 text-[#064343] transition-transform duration-200 shrink-0 stroke-[2.2] ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg overflow-hidden">
          <div className="p-2 border-b border-[#F1F5F9] flex items-center gap-2">
            <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full text-[13px] text-[#202939] placeholder:text-[#94A3B8] outline-none bg-transparent"
              autoFocus
            />
          </div>
          <div className="max-h-[210px] overflow-y-auto py-1">
            {isLoading ? (
              <div className="px-3 py-3 text-[13px] text-[#64748B] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#064343]" />
                <span>Đang tải danh sách...</span>
              </div>
            ) : (
              <>
                {visibleOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setQuery('');
                      setOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-[13.5px] hover:bg-[#F0F5F5] cursor-pointer ${
                      value === opt ? 'bg-[#F0F5F5] text-[#064343] font-medium' : 'text-[#202939]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                {filtered.length > 120 && (
                  <div className="px-3 py-1.5 text-[12px] text-[#94A3B8] border-t border-[#F1F5F9]">
                    Nhập từ khóa để lọc thêm ({filtered.length - 120} mục khác)...
                  </div>
                )}
                {query.trim() && !options.some((o) => o.toLowerCase() === query.trim().toLowerCase()) && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(query.trim());
                      setQuery('');
                      setOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-[13.5px] text-[#064343] hover:bg-[#F0F5F5] cursor-pointer border-t border-[#F1F5F9]"
                  >
                    Dùng &ldquo;{query.trim()}&rdquo;
                  </button>
                )}
                {filtered.length === 0 && !query.trim() && (
                  <div className="px-3 py-2 text-[13px] text-[#94A3B8]">{emptyMessage}</div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ProvinceCombobox({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <SearchableAddressCombobox
      id={id}
      value={value}
      onChange={onChange}
      options={VIETNAM_PROVINCES}
      placeholder="Chọn hoặc tìm tỉnh/thành phố"
      searchPlaceholder="Tìm tỉnh/thành phố..."
    />
  );
}

export function WardCombobox({
  id,
  province,
  value,
  onChange,
}: {
  id?: string;
  province?: string;
  value: string;
  onChange: (val: string) => void;
}) {
  const { data: apiProvinces } = useQuery({
    queryKey: ['vn-provinces'],
    queryFn: fetchProvinces,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  });

  const matchedProvinceCode = useMemo(() => {
    if (!province || !apiProvinces) return null;
    const key = normalizeProvinceKey(province);
    const matched = apiProvinces.find((p) => normalizeProvinceKey(p.name) === key);
    return matched?.code ?? null;
  }, [province, apiProvinces]);

  const { data: wards, isLoading: isWardsLoading } = useQuery({
    queryKey: ['vn-wards', matchedProvinceCode],
    queryFn: () => fetchWardsByProvinceCode(matchedProvinceCode!),
    enabled: matchedProvinceCode !== null,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  });

  return (
    <SearchableAddressCombobox
      id={id}
      value={value}
      onChange={onChange}
      options={province ? (wards ?? []) : []}
      placeholder="Chọn hoặc nhập phường/xã"
      searchPlaceholder="Tìm hoặc nhập phường/xã..."
      isLoading={Boolean(province && matchedProvinceCode !== null && isWardsLoading)}
      emptyMessage={province ? 'Không có dữ liệu phường/xã' : 'Vui lòng chọn Tỉnh/Thành phố trước'}
    />
  );
}
