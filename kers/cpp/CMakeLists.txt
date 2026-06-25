cmake_minimum_required(VERSION 3.14)
project(kers_sim)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_BUILD_TYPE Release)

add_executable(kers_sim
    main.cpp
)

target_include_directories(kers_sim PRIVATE ${CMAKE_SOURCE_DIR})

# Optimizations
if(MSVC)
    target_compile_options(kers_sim PRIVATE /O2 /W4)
else()
    target_compile_options(kers_sim PRIVATE -O2 -Wall)

    # Link math lib on non-MSVC toolchains
    target_link_libraries(kers_sim m)
endif()
