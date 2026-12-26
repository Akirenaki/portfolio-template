// Hydra (Hya): the stars and figure lines, subset from d3-celestial 0.7.35
// (data/stars.6.json, data/constellations.lines.json, data/starnames.json).
// J2000 positions in degrees (ra runs -180..180), apparent magnitude and B-V.
// https://github.com/ofrohn/d3-celestial - BSD-3-Clause, notice below. Keep it.
//
// Copyright (c) 2015, Olaf Frohn
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:
//
// 1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
//
// 2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
//
// 3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

export const HYDRA_STARS = [
  {"hip": 43109, "name": "Ashlesha", "ra": 131.6938, "dec": 6.4188, "mag": 3.38, "bv": 0.685},
  {"hip": 43234, "name": "ρ Hydrae", "ra": 132.1082, "dec": 5.8378, "mag": 4.35, "bv": -0.044},
  {"hip": 42799, "name": "η Hydrae", "ra": 130.8061, "dec": 3.3987, "mag": 4.3, "bv": -0.192},
  {"hip": 42402, "name": "Minchir", "ra": 129.6893, "dec": 3.3414, "mag": 4.45, "bv": 1.216},
  {"hip": 42313, "name": "Minazal", "ra": 129.414, "dec": 5.7038, "mag": 4.14, "bv": 0.003},
  {"hip": 43813, "name": "ζ Hydrae", "ra": 133.8484, "dec": 5.9456, "mag": 3.11, "bv": 0.978},
  {"hip": 45336, "name": "θ Hydrae", "ra": 138.5911, "dec": 2.3143, "mag": 3.89, "bv": -0.06},
  {"hip": 47431, "name": "Ukdah", "ra": 144.964, "dec": -1.1428, "mag": 3.9, "bv": 1.313},
  {"hip": 46390, "name": "Alphard", "ra": 141.8968, "dec": -8.6586, "mag": 1.99, "bv": 1.44},
  {"hip": 48356, "name": "Zhang", "ra": 147.8696, "dec": -14.8466, "mag": 4.11, "bv": 0.918},
  {"hip": 49841, "name": "λ Hydrae", "ra": 152.647, "dec": -12.3541, "mag": 3.61, "bv": 1.007},
  {"hip": 51069, "name": "μ Hydrae", "ra": 156.5226, "dec": -16.8363, "mag": 3.83, "bv": 1.456},
  {"hip": 52943, "name": "ν Hydrae", "ra": 162.4062, "dec": -16.1936, "mag": 3.11, "bv": 1.232},
  {"hip": 56343, "name": "ξ Hydrae", "ra": 173.2505, "dec": -31.8576, "mag": 3.54, "bv": 0.947},
  {"hip": 57936, "name": "β Hydrae", "ra": 178.2272, "dec": -33.9081, "mag": 4.29, "bv": -0.1},
  {"hip": 64962, "name": "γ Hydrae", "ra": -160.2696, "dec": -23.1715, "mag": 2.99, "bv": 0.92},
  {"hip": 68895, "name": "π Hydrae", "ra": -148.4071, "dec": -26.6824, "mag": 3.25, "bv": 1.091},
  {"hip": 72571, "name": "E Hydrae", "ra": -137.4279, "dec": -27.9604, "mag": 4.42, "bv": 1.366},
];

// The figure line, as indices into HYDRA_STARS, head first. The head is a closed loop.
export const HYDRA_LINE = [0, 1, 2, 3, 4, 0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
